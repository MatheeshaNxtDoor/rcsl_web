import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { db } from "@/db/index";
import {
    bookings,
    customerProfiles,
    neonAuthUsers,
    savedCarts,
    transactions,
} from "@/db/schema";

const HQ_URL = process.env.RESERVATION_API_URL!;
const HQ_KEY = process.env.RESERVATION_API_KEY!;

const UUID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * GET /api/booking/status?cart=<id>
 *
 * Used by the Booking Confirmed page after HQ redirects the user back.
 * Verifies the payment with HQ and syncs the local transaction/booking
 * status, then returns everything the page needs to render.
 */
export async function GET(request: NextRequest) {
    try {
        const cartId = request.nextUrl.searchParams.get("cart");

        if (!cartId) {
            return NextResponse.json(
                { error: "Missing cart id" },
                { status: 400 }
            );
        }

        const [cart] = await db
            .select()
            .from(savedCarts)
            .where(eq(savedCarts.id, cartId))
            .limit(1);

        if (!cart || !cart.transactionId) {
            return NextResponse.json(
                { error: "Booking not found" },
                { status: 404 }
            );
        }

        const [transaction] = await db
            .select()
            .from(transactions)
            .where(eq(transactions.id, cart.transactionId))
            .limit(1);

        if (!transaction) {
            return NextResponse.json(
                { error: "Transaction not found" },
                { status: 404 }
            );
        }

        const [booking] = await db
            .select()
            .from(bookings)
            .where(eq(bookings.cartId, cart.id))
            .limit(1);

        // ---- Customer email ----------------------------------------------
        // Profiles are keyed by the Neon auth user id — resolve the
        // email from the auth users table. Unlinked- rows (emailless
        // HQ customers) have no email and yield null.
        let customerEmail: string | null = null;

        if (cart.customerId) {
            const [profile] = await db
                .select({ authUserId: customerProfiles.authUserId })
                .from(customerProfiles)
                .where(eq(customerProfiles.id, cart.customerId))
                .limit(1);

            const authUserId = profile?.authUserId ?? null;

            if (authUserId && UUID_RE.test(authUserId)) {
                const [neonUser] = await db
                    .select({ email: neonAuthUsers.email })
                    .from(neonAuthUsers)
                    .where(eq(neonAuthUsers.id, authUserId))
                    .limit(1);

                customerEmail = neonUser?.email ?? null;
            }
        }

        // ---- Verify the payment with HQ --------------------------------
        const statusResponse = await fetch(
            `${HQ_URL}/payment-gateways/payment-transactions/${transaction.hqTransId}/uuid`,
            {
                headers: {
                    Authorization: `Basic ${HQ_KEY}`,
                },
            }
        );

        const statusData = await statusResponse.json();

        if (!statusResponse.ok) {
            throw new Error("HQ transaction status check failed");
        }

        const hqStatus = String(
            statusData?.payment_gateways_transaction?.status ?? ""
        );

        const paid = hqStatus === "paid";

        // ---- Sync local records ----------------------------------------
        await db
            .update(transactions)
            .set({ status: paid ? "paid" : hqStatus || "open" })
            .where(eq(transactions.id, transaction.id));

        if (booking && paid && booking.status !== "confirmed") {
            await db
                .update(bookings)
                .set({ status: "confirmed" })
                .where(eq(bookings.id, booking.id));
        }



        return NextResponse.json(
            {
                success: true,
                paid,
                hqStatus,
                bookingNumber: booking?.bookingNumber ?? null,
                hqReservationId: booking?.hq_id ?? null,
                paymentType: transaction.partialPayment ? "partial" : "full",
                amount: transaction.amount,
                currency: transaction.currency,
                paymentLink: transaction.paymentLink,
                customerEmail,
                cart: {
                    pickUpDate: cart.pickUpDate,
                    returnDate: cart.returnDate,
                    pickUpTime: cart.pickUpTime,
                    returnTime: cart.returnTime,
                    pickUpLocation: cart.pickUpLocation,
                    returnLocation: cart.returnLocation,
                    vehicleClassId: cart.vehicleClassId,
                },
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Booking status check failed:", error);

        return NextResponse.json(
            {
                success: false,
                error: "Request Failed",
            },
            { status: 500 }
        );
    }
}
