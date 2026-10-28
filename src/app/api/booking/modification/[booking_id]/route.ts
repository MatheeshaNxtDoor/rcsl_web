import * as React from "react";
import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { Resend } from "resend";

import BookingModified, {
    getBookingModifiedTranslations,
} from "@/components/email-templates/BookingModified";
import { auth } from "@/lib/auth/server";
import { db } from "@/db/index";
import {
    bookings,
    cartAdditionalCharges,
    customerProfiles,
    reservationModifications,
    reservationAdditionalCharges,
    reservatonsCancellations,
    savedCarts,
} from "@/db/schema";
import { isModificationBlocked } from "@/lib/booking/cutoff";

const HQ_URL = process.env.RESERVATION_API_URL!;
const HQ_KEY = process.env.RESERVATION_API_KEY!;

const UUID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type DesiredCharge = {
    id: number;
    quantity: number;
};

// "8:00" -> "08:00:00" — HQ and the local time columns want HH:mm:ss.
function normalizeTime(value: string): string {
    const parts = value.split(":");

    while (parts.length < 3) {
        parts.push("00");
    }

    return parts.slice(0, 3).join(":");
}

/**
 * POST /api/booking/modification/[booking_id]
 *
 * Applies a booking modification on HQ (dates, locations, vehicle class,
 * additional-charge diffs) and mirrors it locally: the saved cart is
 * updated, its charges are replaced, and a modification audit record is
 * written with one row per changed charge.
 */
export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ booking_id: string }> }
) {
    try {
        const { booking_id } = await params;

        const { data: session } = await auth.getSession();

        if (!session?.user) {
            return NextResponse.json(
                { error: "Not Authenticated" },
                { status: 401 }
            );
        }

        const [profile] = await db
            .select({
                id: customerProfiles.id,
                firstName: customerProfiles.firstName,
                lastName: customerProfiles.lastName,
            })
            .from(customerProfiles)
            .where(eq(customerProfiles.authUserId, session.user.id))
            .limit(1);

        if (!profile) {
            return NextResponse.json(
                { error: "Not Authenticated" },
                { status: 401 }
            );
        }

        // Guard before the query — a malformed uuid would make Postgres throw.
        if (!UUID_RE.test(booking_id)) {
            return NextResponse.json(
                { error: "Booking not found" },
                { status: 404 }
            );
        }

        // Query the booking — only the caller's own bookings.
        const [row] = await db
            .select({
                bookingId: bookings.id,
                bookingNumber: bookings.bookingNumber,
                hqId: bookings.hq_id,
                platform: bookings.platform,
                cartId: bookings.cartId,
                pickUpDate: savedCarts.pickUpDate,
                pickUpTime: savedCarts.pickUpTime,
            })
            .from(bookings)
            .innerJoin(savedCarts, eq(bookings.cartId, savedCarts.id))
            .where(
                and(
                    eq(bookings.id, booking_id),
                    eq(savedCarts.customerId, profile.id)
                )
            )
            .limit(1);

        if (!row) {
            return NextResponse.json(
                { error: "Booking not found" },
                { status: 404 }
            );
        }

        // Modifications are only supported for website bookings — OTA
        // bookings are managed on the platform they were booked through.
        if (row.platform !== "rcsl_web") {
            return NextResponse.json(
                {
                    error:
                        "This booking was made through another platform and can only be managed there",
                },
                { status: 403 }
            );
        }

        // A cancelled booking can no longer be modified.
        const [alreadyCancelled] = await db
            .select({ id: reservatonsCancellations.id })
            .from(reservatonsCancellations)
            .where(eq(reservatonsCancellations.bookingId, booking_id))
            .limit(1);

        if (alreadyCancelled) {
            return NextResponse.json(
                { error: "Booking already cancelled" },
                { status: 400 }
            );
        }

        // Modifications close 48 hours before the pickup.
        if (isModificationBlocked(row.pickUpDate, row.pickUpTime)) {
            return NextResponse.json(
                {
                    error:
                        "This booking can no longer be modified — the pickup is within 48 hours",
                },
                { status: 400 }
            );
        }

        const body = await request.json();

        const {
            pick_up_date,
            pick_up_time,
            return_date,
            return_time,
            pick_up_location,
            drop_off_location,
            vehicle_class_id,
            plan_id,
            additional_charges,
        } = body;

        if (
            !pick_up_date ||
            !pick_up_time ||
            !return_date ||
            !return_time ||
            !pick_up_location ||
            !drop_off_location ||
            !vehicle_class_id ||
            !plan_id
        ) {
            return NextResponse.json(
                { error: "Missing required modification fields" },
                { status: 400 }
            );
        }

        const normalizedPickUpTime = normalizeTime(String(pick_up_time));
        const normalizedReturnTime = normalizeTime(String(return_time));

        const newVehicleClassId = Number(vehicle_class_id);
        const newPickUpLocation = Number(pick_up_location);
        const newReturnLocation = Number(drop_off_location);

        // ---- Desired charge set (plan + extras) ----------------------------
        const desiredCharges = new Map<number, number>();

        desiredCharges.set(Number(plan_id), 1);

        for (const charge of (additional_charges ?? []) as DesiredCharge[]) {
            if (
                Number.isInteger(charge.id) &&
                Number(charge.quantity) > 0
            ) {
                desiredCharges.set(Number(charge.id), Number(charge.quantity));
            }
        }

        // ---- Diff against the charges currently on the cart ----------------
        const currentRows = await db
            .select({
                additionalChargeId: cartAdditionalCharges.additionalChargeId,
                quantity: cartAdditionalCharges.quantity,
            })
            .from(cartAdditionalCharges)
            .where(eq(cartAdditionalCharges.cartId, row.cartId));

        const currentCharges = new Map<number, number>();

        for (const current of currentRows) {
            currentCharges.set(
                Number(current.additionalChargeId),
                Number(current.quantity)
            );
        }

        // Every charge involved in the modification — kept, removed,
        // added, or modified. HQ expects the FULL desired list.
        const allChargeIds = new Set([
            ...currentCharges.keys(),
            ...desiredCharges.keys(),
        ]);

        // The actual changes, for the local audit records.
        const chargeChanges: {
            id: number;
            quantity: number;
            addOrRemove: "add" | "remove" | "modify";
        }[] = [];

        for (const chargeId of allChargeIds) {
            const currentQuantity = currentCharges.get(chargeId) ?? 0;
            const desiredQuantity = desiredCharges.get(chargeId) ?? 0;

            if (currentQuantity === desiredQuantity) continue;

            chargeChanges.push({
                id: chargeId,
                quantity: desiredQuantity,
                addOrRemove:
                    desiredQuantity === 0
                        ? "remove"
                        : currentQuantity === 0
                            ? "add"
                            : "modify",
            });
        }

        // ---- Update HQ ------------------------------------------------------
        const formData = new FormData();

        formData.append("pick_up_date", String(pick_up_date));
        formData.append("pick_up_time", normalizedPickUpTime);
        formData.append("return_date", String(return_date));
        formData.append("return_time", normalizedReturnTime);
        formData.append("pick_up_location", String(newPickUpLocation));
        formData.append("return_location", String(newReturnLocation));
        formData.append("vehicle_class_id", String(newVehicleClassId));

        // The FULL desired charge list goes to HQ — unchanged charges are
        // re-sent with their quantity (dropping them would remove them
        // from the reservation), removed ones as id_0, added/modified
        // ones as id_quantity.
        for (const chargeId of allChargeIds) {
            const desiredQuantity = desiredCharges.get(chargeId) ?? 0;

            formData.append(
                "additional_charges[]",
                `${chargeId}_${desiredQuantity}`
            );
        }

        const hqResponse = await fetch(
            `${HQ_URL}/car-rental/reservations/${row.hqId}/update`,
            {
                method: "POST",
                headers: {
                    Authorization: `Basic ${HQ_KEY}`,
                    Accept: "application/json",
                },
                body: formData,
            }
        );

        const hqData = await hqResponse.json().catch(() => null);

        if (!hqResponse.ok) {
            console.error(
                "HQ reservation update failed:",
                hqResponse.status,
                hqData
            );

            return NextResponse.json(
                { error: "Failed to update the reservation on HQ" },
                { status: 502 }
            );
        }

        // ---- Mirror the modification locally --------------------------------
        await db
            .update(savedCarts)
            .set({
                pickUpDate: String(pick_up_date),
                pickUpTime: normalizedPickUpTime,
                returnDate: String(return_date),
                returnTime: normalizedReturnTime,
                pickUpLocation: newPickUpLocation,
                returnLocation: newReturnLocation,
                vehicleClassId: newVehicleClassId,
            })
            .where(eq(savedCarts.id, row.cartId));

        // Replace the cart's charges with the new desired set.
        await db
            .delete(cartAdditionalCharges)
            .where(eq(cartAdditionalCharges.cartId, row.cartId));

        if (desiredCharges.size > 0) {
            await db.insert(cartAdditionalCharges).values(
                [...desiredCharges.entries()].map(([chargeId, quantity]) => ({
                    cartId: row.cartId,
                    additionalChargeId: chargeId,
                    quantity,
                }))
            );
        }

        // ---- Modification audit records --------------------------------------
        const [modification] = await db
            .insert(reservationModifications)
            .values({
                bookingId: row.bookingId,
                pickUpTime: normalizedPickUpTime,
                returnTime: normalizedReturnTime,
                pickUpDate: String(pick_up_date),
                returnDate: String(return_date),
                pickUpLocation: newPickUpLocation,
                returnLocation: newReturnLocation,
                vehicleId: newVehicleClassId,
            })
            .returning({ id: reservationModifications.id });

        if (modification && chargeChanges.length > 0) {
            await db.insert(reservationAdditionalCharges).values(
                chargeChanges.map((change) => ({
                    reservationModificationId: modification.id,
                    additionalChargeId: change.id,
                    quantity: change.quantity,
                    addOrRemove: change.addOrRemove,
                }))
            );
        }

        // Send booking modified email
        const recipientEmail = String(session.user.email ?? "").trim().toLowerCase();
        if (recipientEmail && process.env.RESEND_API_KEY) {
            try {
                const resend = new Resend(process.env.RESEND_API_KEY);
                const bookingNumber = row.bookingNumber || row.bookingId;
                const recipientName =
                    [profile.firstName, profile.lastName].filter(Boolean).join(" ") ||
                    undefined;
                const baseUrl = process.env.PUBLIC_DOMAIN
                    ? (process.env.PUBLIC_DOMAIN.startsWith("http")
                          ? process.env.PUBLIC_DOMAIN
                          : `https://${process.env.PUBLIC_DOMAIN}`)
                    : "https://rentalcarssrilanka.com";
                const bookingUrl = `${baseUrl}/account/booking/${row.bookingId}`;

                const userLocale = "en";
                const translations = getBookingModifiedTranslations(userLocale);
                const subject = translations.subject.replace(
                    "{booking_number}",
                    bookingNumber
                );

                await resend.emails.send({
                    from:
                        process.env.RESEND_FROM_EMAIL ||
                        "Rental Cars Sri Lanka <reservations@testmails.flexo.lol>",
                    to: recipientEmail,
                    subject,
                    react: React.createElement(BookingModified, {
                        bookingNumber,
                        recipientName,
                        bookingUrl,
                        locale: userLocale,
                    }),
                });
            } catch (emailError) {
                console.error("Failed to send booking modified email:", emailError);
            }
        }

        return NextResponse.json(
            {
                success: true,
                changedCharges: chargeChanges,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Booking modification failed:", error);

        return NextResponse.json(
            { error: "Request Failed" },
            { status: 500 }
        );
    }
}
