import * as React from "react";
import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";

import { db } from "@/db/index";
import {
    billingAddresses,
    bookings,
    cartAdditionalCharges,
    customerProfiles,
    neonAuthUsers,
    savedCarts,
    transactions,
} from "@/db/schema";
import AdminPendingBookingNotification from "@/components/email-templates/AdminPendingBookingNotification";
import { getBaseUrl, sendAdminNotification } from "@/lib/email/admin-notifications";

const HQ_URL = process.env.RESERVATION_API_URL!;
const HQ_KEY = process.env.RESERVATION_API_KEY!;


import type { PayableCurrencies } from '@/components/sections/Reservation/types';
// Set of allowed payable currencies
const PAYABLE_CURRENCIES: Set<PayableCurrencies> = new Set([
    'usd',
    'sgd',
    'nzd',
    'jpy',
    'gbp',
    'eur',
    'cad',
    'aud',
]);

/**
 * Confirms the booking on HQ and returns the payment link:
 *  1. Load the saved cart + customer profile (for the HQ customer id).
 *  2. POST /car-rental/reservations/confirm on HQ (payment_method_id 3).
 *  3. Create the booking row (RCSL-xxxxx from booking_seq) + transaction row
 *     with the HQ payment link, and link them on the cart.
 *  4. Return the payment link — the client redirects the user to it.
 */
export async function POST(request: NextRequest) {
    try {

        const rawCurrency = request.cookies.get('rcsl_selected_currency')?.value?.toLowerCase();
        const body = await request.json();
        const { cartId, paymentType, totalAmount } = body;

        if (!cartId || (paymentType !== "full" && paymentType !== "partial")) {
            return NextResponse.json(
                { error: "cartId and a valid paymentType are required" },
                { status: 400 }
            );
        }

        const totalNum = Number(totalAmount ?? 0);
        const partialNum = totalNum * 0.5;
        // If partial payment is possible (<= 2000), allow online payment link.
        // If neither partial nor full payment is possible (> 2000) OR paymentType is full and totalNum > 2000,
        // mark as exceedsLimit so HQ is called without generating a payment link.
        const isPartialPossible = totalNum > 0 ? partialNum <= 2000 : true;
        const exceedsLimit = !isPartialPossible || (paymentType === "full" && totalNum > 2000);

        // ---- Load the cart ---------------------------------------------
        const [cart] = await db
            .select()
            .from(savedCarts)
            .where(eq(savedCarts.id, String(cartId)))
            .limit(1);

        if (!cart) {
            return NextResponse.json(
                { error: "Cart not found" },
                { status: 404 }
            );
        }

        // ---- Customer profile (holds the HQ customer id) ---------------
        let hqCustomerId: number | null = null;
        let customerProfile: typeof customerProfiles.$inferSelect | null = null;
        let customerEmail: string | null = null;

        if (cart.customerId) {
            const [profile] = await db
                .select()
                .from(customerProfiles)
                .where(eq(customerProfiles.id, cart.customerId))
                .limit(1);

            customerProfile = profile ?? null;
            hqCustomerId = profile?.hq_id ? Number(profile.hq_id) : null;

            if (profile?.authUserId) {
                const [neonUser] = await db
                    .select({ email: neonAuthUsers.email })
                    .from(neonAuthUsers)
                    .where(eq(neonAuthUsers.id, profile.authUserId))
                    .limit(1);

                customerEmail = neonUser?.email ?? null;
            }
        }

        if (!hqCustomerId) {
            return NextResponse.json(
                { error: "Customer is not registered on HQ yet" },
                { status: 400 }
            );
        }

        // ---- Selected charges (plan + extras) ---------------------------
        const chargeRows = await db
            .select({
                additionalChargeId: cartAdditionalCharges.additionalChargeId,
                quantity: cartAdditionalCharges.quantity,
            })
            .from(cartAdditionalCharges)
            .where(eq(cartAdditionalCharges.cartId, cart.id));

        // ---- Call HQ confirm --------------------------------------------
        const origin = request.nextUrl.origin;
        const locale = request.nextUrl.searchParams.get("locale") || "en";
        const finalCurrency: PayableCurrencies =
            rawCurrency && PAYABLE_CURRENCIES.has(rawCurrency as PayableCurrencies)
                ? (rawCurrency as PayableCurrencies)
                : 'usd'

        const params = new URLSearchParams({
            customer_id: String(hqCustomerId),
            brand_id: "1",
            pick_up_date: String(cart.pickUpDate),
            return_date: String(cart.returnDate),
            pick_up_time: String(cart.pickUpTime),
            return_time: String(cart.returnTime),
            vehicle_class_id: String(cart.vehicleClassId),
            pick_up_location: String(cart.pickUpLocation),
            return_location: String(cart.returnLocation),
            return_payment_link: exceedsLimit ? "0" : "1",
            currency: finalCurrency,
            payment_external_redirect: `${origin}/${locale}/booking/confirmed?cart=${cart.id}`,
            set_amount_to_pay_online_from_settings:
                paymentType === "partial" ? "1" : "0",
        });

        if (body.limited_mileage === true || cart.limitedMileage === true) {
            params.set("rate_code", String(process.env.LIMITED_MILEAGE_CODE));
        } else {
            params.set("rate_code", String(process.env.UNLIMITED_MILEAGE_CODE))
        }



        for (const charge of chargeRows) {
            params.append(
                "additional_charges[]",
                charge.quantity > 1
                    ? `${charge.additionalChargeId}_${charge.quantity}`
                    : `${charge.additionalChargeId}`
            );
        }

        if (cart.couponCode) {
            params.set("coupon_code", cart.couponCode);
        }

        const confirmResponse = await fetch(
            `${HQ_URL}/car-rental/reservations/confirm?${params.toString()}`,
            {
                method: "POST",
                headers: {
                    Authorization: `Basic ${HQ_KEY}`,
                },
            }
        );

        const data = await confirmResponse.json();

        if (!confirmResponse.ok || data.success === false) {
            const message =
                data?.errors?.error_message ||
                data?.message ||
                `HQ confirm failed with ${confirmResponse.status}`;

            throw new Error(message);
        }

        const reservation = data?.data?.reservation;
        const transaction = data?.data?.transaction;

        if (!reservation?.id) {
            throw new Error("HQ did not return a reservation");
        }

        if (!exceedsLimit && (!transaction?.uuid || !transaction?.payment_link)) {
            throw new Error("HQ did not return a reservation and payment link");
        }

        // ---- Add flight number comment to HQ reservation ----------------
        const flightNumber = (
            body.flightNumber ||
            body.flight_number ||
            cart.flightNumber ||
            ""
        ).trim();

        if (flightNumber && cart.flightNumber !== flightNumber) {
            await db
                .update(savedCarts)
                .set({ flightNumber })
                .where(eq(savedCarts.id, cart.id));
        }

        if (flightNumber) {
            try {
                const commentParam = encodeURIComponent(`Flight Number: ${flightNumber}`);
                const commentResponse = await fetch(
                    `${HQ_URL}/car-rental/reservations/${reservation.id}/comments?comment=${commentParam}`,
                    {
                        method: "POST",
                        headers: {
                            Authorization: `Basic ${HQ_KEY}`,
                        },
                    }
                );

                if (!commentResponse.ok) {
                    console.error(
                        "Failed to add flight number comment to HQ reservation:",
                        commentResponse.status,
                        await commentResponse.text().catch(() => "")
                    );
                }
            } catch (commentError) {
                console.error(
                    "Error adding flight number comment to HQ reservation:",
                    commentError
                );
            }
        }

        // ---- Latest billing address for the booking record --------------
        let billingAddressId: string | null = null;

        if (cart.customerId) {
            const [billing] = await db
                .select({ id: billingAddresses.id })
                .from(billingAddresses)
                .where(eq(billingAddresses.customerId, cart.customerId))
                .orderBy(desc(billingAddresses.createdAt))
                .limit(1);

            billingAddressId = billing?.id ?? null;
        }

        // ---- Create the booking row (RCSL-xxxxx via booking_seq) --------
        const [booking] = await db
            .insert(bookings)
            .values({
                cartId: cart.id,
                hq_id: String(reservation.id),
                status: exceedsLimit ? "confirmed" : "pending",
                billingAddress: billingAddressId,
            })
            .returning();

        const bookingNumber = reservation?.prefixed_id;

        await db
            .update(bookings)
            .set({ bookingNumber })
            .where(eq(bookings.id, booking.id));

        // ---- Record the HQ transaction (if online payment link was issued) --
        let transactionId: string | null = null;

        if (!exceedsLimit && transaction?.uuid && transaction?.payment_link) {
            const [transactionRow] = await db
                .insert(transactions)
                .values({
                    hqTransId: transaction.uuid,
                    partialPayment: paymentType === "partial",
                    currency: transaction.amount?.currency ?? "usd",
                    amount: String(transaction.amount?.amount ?? "0"),
                    paymentLink: transaction.payment_link,
                    status: "pending",
                })
                .returning();

            transactionId = transactionRow.id;

            await db
                .update(savedCarts)
                .set({ transactionId: transactionRow.id })
                .where(eq(savedCarts.id, cart.id));
        }

        const chargedAmount = Number(transaction?.amount?.amount ?? 0);
        if (exceedsLimit || (!isPartialPossible && chargedAmount > 2000)) {
            if (!exceedsLimit) {
                await db
                    .update(bookings)
                    .set({ status: "confirmed" })
                    .where(eq(bookings.id, booking.id));
            }

            // Notify all admins via email
            const baseUrl = getBaseUrl(request.nextUrl.origin);
            const customerName = customerProfile
                ? `${customerProfile.firstName} ${customerProfile.lastName}`.trim()
                : undefined;

            await sendAdminNotification({
                subject: ` Pending Booking (#${bookingNumber}): Action Required`,
                react: React.createElement(AdminPendingBookingNotification, {
                    bookingNumber: String(bookingNumber),
                    customerName: customerName || undefined,
                    customerEmail: customerEmail ?? undefined,
                    customerPhone: customerProfile?.phone ?? undefined,
                    totalAmount: totalNum > 0 ? `USD ${totalNum.toFixed(2)}` : undefined,
                    pickUpDate: `${cart.pickUpDate} ${cart.pickUpTime}`,
                    returnDate: `${cart.returnDate} ${cart.returnTime}`,
                    flightNumber: flightNumber || undefined,
                    adminUrl: `${baseUrl}/en/admin/carts`,
                }),
            });

            return NextResponse.json(
                {
                    success: true,
                    exceedsLimit: true,
                    paymentLink: null,
                    bookingNumber,
                    message:
                        'This booking exceeds the 2000 USD limit that supported by our payment gateway. Your booking is placed as "Pending" and one of our support agent will reach to you',
                },
                { status: 200 }
            );
        }

        return NextResponse.json(
            {
                success: true,
                exceedsLimit: false,
                paymentLink: transaction?.payment_link ?? null,
                bookingNumber,
                transactionId,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Booking confirmation failed:", error);

        return NextResponse.json(
            {
                success: false,
                error:
                    error instanceof Error ? error.message : "Request Failed",
            },
            { status: 500 }
        );
    }
}
