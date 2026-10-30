import { NextResponse } from "next/server";
import { and, desc, eq, inArray } from "drizzle-orm";

import { auth } from "@/lib/auth/server";
import { db } from "@/db/index";
import { bookings, customerProfiles, onlineCheckIns, savedCarts } from "@/db/schema";

const HQ_URL = process.env.RESERVATION_API_URL!;
const HQ_KEY = process.env.RESERVATION_API_KEY!;

// Only the fields the account page reads from the HQ reservation payload.
type HqReservationResponse = {
    data?: {
        reservation?: {
            status?: string;
            pick_up_date?: string; // "2026-10-20 17:00:00"
            return_date?: string;
            pick_up_time?: string; // "22:30"
            return_time?: string;
            pick_up_location_label?: string;
            return_location_label?: string;
            public_link?: string;
        };
        selected_vehicle_class?: {
            vehicle_class?: {
                label?: string;
                image?: string;
            };
        };
    };
};

/**
 * GET /api/bookings
 *
 * Lists the session user's bookings — confirmed ones plus cancelled ones
 * (which the account page shows under Past Bookings). Each local booking
 * only holds the HQ reservation id, so every booking is enriched with its
 * HQ reservation (vehicle, location, dates, status) per docs/accounts.md.
 * A booking whose HQ fetch fails still appears, falling back to the saved
 * cart data.
 */
export async function GET() {
    try {
        const { data: session } = await auth.getSession();

        if (!session?.user) {
            return NextResponse.json(
                { error: "Not authenticated" },
                { status: 401 }
            );
        }

        const [profile] = await db
            .select()
            .from(customerProfiles)
            .where(eq(customerProfiles.authUserId, session.user.id))
            .limit(1);

        if (!profile) {
            return NextResponse.json(
                { success: true, bookings: [] },
                { status: 200 }
            );
        }

        const rows = await db
            .select({ booking: bookings, cart: savedCarts })
            .from(bookings)
            .innerJoin(savedCarts, eq(bookings.cartId, savedCarts.id))
            .where(
                and(
                    eq(savedCarts.customerId, profile.id),
                    inArray(bookings.status, ["confirmed", "cancelled"])
                )
            )
            .orderBy(desc(savedCarts.pickUpDate));

        // Online check-in status per booking — null when none exists.
        const bookingIds = rows.map(({ booking }) => booking.id);

        const checkIns = bookingIds.length
            ? await db
                .select({
                    bookingId: onlineCheckIns.bookingId,
                    status: onlineCheckIns.status,
                })
                .from(onlineCheckIns)
                .where(inArray(onlineCheckIns.bookingId, bookingIds))
            : [];

        const checkInByBooking = new Map(
            checkIns.map((checkIn) => [checkIn.bookingId, checkIn.status])
        );

        const enriched = await Promise.all(
            rows.map(async ({ booking, cart }) => {
                const fallback = {
                    id: booking.id,
                    bookingNumber: booking.bookingNumber ?? null,
                    status: booking.status ?? "confirmed",
                    checkInStatus: checkInByBooking.get(booking.id) ?? null,
                    vehicleName: null as string | null,
                    vehicleImage: null as string | null,
                    pickUpLocation: null as string | null,
                    returnLocation: null as string | null,
                    pickUpDate: cart.pickUpDate,
                    pickUpTime: cart.pickUpTime,
                    returnDate: cart.returnDate,
                    returnTime: cart.returnTime,
                    publicLink: null as string | null,
                };

                if (!booking.hq_id) return fallback;

                try {
                    const hqResponse = await fetch(
                        `${HQ_URL}/car-rental/reservations/${booking.hq_id}`,
                        {
                            headers: {
                                Authorization: `Basic ${HQ_KEY}`,
                            },
                            cache: "no-store",
                        }
                    );

                    if (!hqResponse.ok) return fallback;

                    const hqData: HqReservationResponse =
                        await hqResponse.json();

                    const reservation = hqData.data?.reservation;
                    const vehicleClass =
                        hqData.data?.selected_vehicle_class?.vehicle_class;

                    return {
                        ...fallback,
                        status: reservation?.status ?? fallback.status,
                        vehicleName: vehicleClass?.label ?? null,
                        vehicleImage: vehicleClass?.image ?? null,
                        pickUpLocation:
                            reservation?.pick_up_location_label ?? null,
                        returnLocation:
                            reservation?.return_location_label ?? null,
                        pickUpDate:
                            fallback.pickUpDate ??
                            reservation?.pick_up_date?.slice(0, 10),
                        pickUpTime:
                            fallback.pickUpTime ??
                            reservation?.pick_up_time,
                        returnDate:
                            fallback.returnDate ??
                            reservation?.return_date?.slice(0, 10),
                        returnTime:
                            fallback.returnTime ??
                            reservation?.return_time,
                        publicLink: null,
                    };
                } catch {
                    return fallback;
                }
            })
        );

        return NextResponse.json(
            { success: true, bookings: enriched },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error whilist fetching the user's bookings:", error);

        return NextResponse.json(
            {
                success: false,
                error: "Request Failed",
            },
            { status: 500 }
        );
    }
}
