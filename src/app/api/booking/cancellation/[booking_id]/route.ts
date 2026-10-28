import * as React from "react";
import { db } from "@/db/index";
import {
    bookings,
    cnacellationPolicies,
    customerProfiles,
    reservatonsCancellations,
    savedCarts,
} from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { auth } from "@/lib/auth/server";
import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import BookingCancelled, {
    getBookingCancelledTranslations,
} from "@/components/email-templates/BookingCancelled";

const HQ_URL = process.env.RESERVATION_API_URL!;
const HQ_KEY = process.env.RESERVATION_API_KEY!;

const UUID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// HQ additional-charge category for rental plans (Standard / Plus /
// Premium).
const RENTAL_PACKAGE_CATEGORY_ID = 5;

type HqMoney = {
    currency?: string;
    currency_icon?: string;
    amount?: string;
    usd_amount?: string;
    amount_for_display?: string;
};

type HqAdditionalCharge = {
    id: number;
    label?: string;
    additional_charge_category?: {
        id: number;
        label?: { en?: string };
    };
    mandatory?: string[]; // e.g. ["1"] — non-empty means mandatory
    selected?: boolean;
    selected_quantity?: number;
    charge_type?: string; // "daily" | "amount" | ...
    short_description?: string;
    base_price?: string; // per unit, without taxes (raw decimal string)
    total_price?: HqMoney; // quantity x unit, without taxes
};

type HqTax = {
    name?: string;
    base_price?: string; // e.g. "18.0000000" — the rate
    charge_type?: string; // "percent"
    total_amount?: HqMoney;
};

type HqReservationResponse = {
    data?: {
        reservation?: {
            status?: string;
            pick_up_date?: string; // "2026-10-23 08:00:00"
            return_date?: string;
            pick_up_time?: string; // "13:30"
            return_time?: string;
            pick_up_location_label?: string;
            return_location_label?: string;
            public_link?: string;
            total_days?: number;
            taxes_amount?: string;
            total_price?: HqMoney;
        };
        selected_vehicle_class?: {
            price?: {
                total_days?: number;
                base_price?: HqMoney; // whole rental, without taxes
                details?: Array<{
                    base_daily_price?: HqMoney; // per day, without taxes
                }>;
            };
            vehicle_class?: {
                label?: string;
                image?: string;
                short_description?: string;
            };
        };
        selected_additional_charges?: HqAdditionalCharge[];
        applicable_taxes?: HqTax[];
        total?: {
            outstanding_balance?: HqMoney;
            total_paid?: HqMoney;
        };
    };
};

type CancellationContext = {
    bookingId: string;
    bookingNumber: string | null;
    recipientName?: string;
    recipientEmail?: string;
    hqReservationId: string;
    policy: typeof cnacellationPolicies.$inferSelect;
    lateCancellation: boolean;
    refundPercentage: number;
};

/**
 * Everything GET and POST both need: authenticated caller, their own
 * booking, not already cancelled, and the cancellation policy that
 * applies to the reservation's plan.
 */
async function loadCancellationContext(
    booking_id: string
): Promise<{ context: CancellationContext } | { error: NextResponse }> {
    const { data: session } = await auth.getSession();

    if (!session?.user) {
        return {
            error: NextResponse.json(
                { error: "Not Authenticated" },
                { status: 401 }
            ),
        };
    }

    const [profile] = await db.select({
        id: customerProfiles.id,
        firstName: customerProfiles.firstName,
        lastName: customerProfiles.lastName,
    }).from(customerProfiles).where(eq(customerProfiles.authUserId, session.user.id)).limit(1)

    if (!profile) {
        return {
            error: NextResponse.json(
                { error: "Not Authenticated" },
                { status: 401 }
            ),
        };
    }

    // Guard before the query — a malformed uuid would make Postgres throw.
    if (!UUID_RE.test(booking_id)) {
        return {
            error: NextResponse.json(
                { error: "Booking not found" },
                { status: 404 }
            ),
        };
    }

    // Query the booking — only the caller's own bookings.
    const [booking] = await db
        .select({
            id: bookings.id,
            bookingNumber: bookings.bookingNumber,
            hqId: bookings.hq_id,
            platform: bookings.platform
        })
        .from(bookings)
        .innerJoin(savedCarts, eq(bookings.cartId, savedCarts.id))
        .where(
            and(
                eq(bookings.id, booking_id),
                eq(savedCarts.customerId, profile.id)
            )
        )
        .limit(1)

    if (!booking) {
        return {
            error: NextResponse.json(
                { error: "Booking not found" },
                { status: 404 }
            ),
        };
    }

    // Cancellations are only supported for website bookings — OTA
    // bookings are managed on the platform they were booked through.
    if (booking.platform !== "rcsl_web") {
        return {
            error: NextResponse.json(
                {
                    error:
                        "This booking was made through another platform and can only be managed there",
                },
                { status: 403 }
            ),
        };
    }

    // Query to check if a cancellation is Already Logged
    const [alreadyCancelled] = await db.select({
        id: reservatonsCancellations.id,
    }).from(reservatonsCancellations).where(eq(reservatonsCancellations.bookingId, booking_id)).limit(1)

    if (alreadyCancelled) {
        return {
            error: NextResponse.json(
                { error: "Booking already cancelled" },
                { status: 400 }
            ),
        };
    }

    // Query the HQ to view the Reservation
    let hqData: HqReservationResponse | null = null;

    if (booking.hqId) {
        try {
            const hqResponse = await fetch(
                `${HQ_URL}/car-rental/reservations/${booking.hqId}`,
                {
                    headers: {
                        Authorization: `Basic ${HQ_KEY}`,
                    },
                    cache: "no-store",
                }
            );

            if (hqResponse.ok) {
                hqData = await hqResponse.json();
            }
        } catch (error) {
            console.error("Error fetching HQ data:", error);
        }
    }

    if (!hqData?.data?.reservation || !booking.hqId) {
        return {
            error: NextResponse.json(
                { error: "Unable to fetch the reservation from HQ" },
                { status: 502 }
            ),
        };
    }

    const reservation = hqData.data.reservation;

    // ---- Plan key: the selected Car rental Packages charge -----------
    // Category 5 charges are the rental plans (Standard / Plus /
    // Premium); the charge label doubles as the policy plan key.
    const charges = hqData.data.selected_additional_charges ?? [];

    const packageCharges = charges.filter(
        (charge) =>
            charge.additional_charge_category?.id ===
            RENTAL_PACKAGE_CATEGORY_ID
    );

    const planCharge =
        packageCharges.find((charge) => charge.selected === true) ??
        packageCharges[0];

    if (!planCharge?.label) {
        return {
            error: NextResponse.json(
                { error: "No rental plan found on this reservation" },
                { status: 422 }
            ),
        };
    }

    // ---- Cancellation policy for the plan -----------------------------
    const [policy] = await db
        .select()
        .from(cnacellationPolicies)
        .where(eq(cnacellationPolicies.planKey, planCharge.label))
        .limit(1)

    if (!policy) {
        return {
            error: NextResponse.json(
                { error: "No cancellation policy found for this plan" },
                { status: 404 }
            ),
        };
    }

    // ---- Free cancellation window ---------------------------------------
    // HQ datetimes are UTC ("2026-11-25 19:30:00").
    const pickUpAt = new Date(
        `${String(reservation.pick_up_date).replace(" ", "T")}Z`
    );

    const cancellationBeforeHours = Number(policy.cancellationBefore);

    if (
        Number.isNaN(pickUpAt.getTime()) ||
        Number.isNaN(cancellationBeforeHours)
    ) {
        return {
            error: NextResponse.json(
                { error: "Invalid reservation or cancellation policy" },
                { status: 422 }
            ),
        };
    }

    // Free while the pickup is more than `cancellationBefore` hours
    // away; inside that window it is a late cancellation.
    const freeCancellationDeadline =
        pickUpAt.getTime() - cancellationBeforeHours * 60 * 60 * 1000;

    const lateCancellation = Date.now() >= freeCancellationDeadline;

    return {
        context: {
            bookingId: booking.id,
            bookingNumber: booking.bookingNumber,
            recipientName: [profile.firstName, profile.lastName].filter(Boolean).join(" ") || undefined,
            recipientEmail: session.user.email,
            hqReservationId: booking.hqId,
            policy,
            lateCancellation,
            refundPercentage: Number(policy.lateCancellationRefund),
        },
    };
}

export async function GET(request: NextRequest,
    { params }: { params: Promise<{ booking_id: string }> }
) {
    try {
        const { booking_id } = await params;

        const loaded = await loadCancellationContext(booking_id);

        if ("error" in loaded) {
            return loaded.error;
        }

        if (!loaded.context.lateCancellation) {
            return NextResponse.json(
                { cancellation: "true", refundPercentage: 100 },
                { status: 200 }
            )
        }

        return NextResponse.json(
            {
                cancellation: "false",
                refundPercentage: loaded.context.refundPercentage,
            },
            { status: 200 }
        )

    } catch (error) {
        console.error("Cancellation eligibility check failed:", error);

        return NextResponse.json(
            { error: "Request Failed" },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest,
    { params }: { params: Promise<{ booking_id: string }> }
) {
    try {
        const { booking_id } = await params;

        const loaded = await loadCancellationContext(booking_id);

        if ("error" in loaded) {
            return loaded.error;
        }

        const { context } = loaded;

        // Optional client-provided reason; the local log requires one.
        let reason = "";

        try {
            const body = await request.json();
            reason = String(body?.reason ?? "").trim();
        } catch {
            reason = "";
        }

        if (!reason) {
            reason = "Customer requested cancellation";
        }

        // ---- Cancel the reservation on HQ ---------------------------------
        const hqResponse = await fetch(
            `${HQ_URL}/car-rental/reservations/${context.hqReservationId}/cancelled`,
            {
                method: "POST",
                headers: {
                    Authorization: `Basic ${HQ_KEY}`,
                    Accept: "application/json",
                },
            }
        );

        if (!hqResponse.ok) {
            const hqError = await hqResponse
                .json()
                .catch(() => null);

            console.error(
                "HQ cancellation failed:",
                hqResponse.status,
                hqError
            );

            return NextResponse.json(
                { error: "Failed to cancel the reservation on HQ" },
                { status: 502 }
            )
        }

        // ---- Log the cancellation locally ---------------------------------
        const [record] = await db
            .insert(reservatonsCancellations)
            .values({
                bookingId: context.bookingId,
                policyId: context.policy.id,
                cancellationReason: reason,
            })
            .returning()

        // Reflect the cancellation on the local booking so it stops
        // appearing in the confirmed bookings list.
        await db
            .update(bookings)
            .set({ status: "cancelled" })
            .where(eq(bookings.id, context.bookingId));

        // Send booking cancelled email
        const recipientEmail = String(context.recipientEmail ?? "").trim().toLowerCase();
        if (recipientEmail && process.env.RESEND_API_KEY) {
            try {
                const resend = new Resend(process.env.RESEND_API_KEY);
                const bookingNumber = context.bookingNumber || context.bookingId;
                const baseUrl = process.env.PUBLIC_DOMAIN
                    ? (process.env.PUBLIC_DOMAIN.startsWith("http") ? process.env.PUBLIC_DOMAIN : `https://${process.env.PUBLIC_DOMAIN}`)
                    : "https://rentalcarssrilanka.com";
                const browseUrl = `${baseUrl}/reserve`;

                const userLocale = "en";
                const translations = getBookingCancelledTranslations(userLocale);
                const subject = translations.subject.replace("{booking_number}", bookingNumber);

                await resend.emails.send({
                    from:
                        process.env.RESEND_FROM_EMAIL ||
                        "Rental Cars Sri Lanka <reservations@testmails.flexo.lol>",
                    to: recipientEmail,
                    subject,
                    react: React.createElement(BookingCancelled, {
                        bookingNumber,
                        recipientName: context.recipientName,
                        browseUrl,
                        locale: userLocale,
                    }),
                });
            } catch (emailError) {
                console.error("Failed to send booking cancelled email:", emailError);
            }
        }

        return NextResponse.json(
            {
                success: true,
                cancellation: record,
                lateCancellation: context.lateCancellation,
                refundPercentage: context.refundPercentage,
            },
            { status: 201 }
        )

    } catch (error) {
        console.error("Booking cancellation failed:", error);

        return NextResponse.json(
            { error: "Request Failed" },
            { status: 500 }
        )
    }
}
