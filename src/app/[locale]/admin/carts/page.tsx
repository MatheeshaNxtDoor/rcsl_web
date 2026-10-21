import type { Metadata } from "next";
import { desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import {
    bookings,
    customerProfiles,
    savedCarts,
    transactions,
} from "@/db/schema";
import CartsList, { CartItem } from "@/components/sections/Admin/CartsList";

export const metadata: Metadata = {
    title: "Carts",
};

export default async function AdminCartsPage() {
    // Select all saved carts that DO NOT have an associated booking
    const rows = await db
        .select({
            cart: savedCarts,
            customer: customerProfiles,
            transaction: transactions,
        })
        .from(savedCarts)
        .leftJoin(bookings, eq(savedCarts.id, bookings.cartId))
        .leftJoin(customerProfiles, eq(savedCarts.customerId, customerProfiles.id))
        .leftJoin(transactions, eq(savedCarts.transactionId, transactions.id))
        .where(isNull(bookings.id))
        .orderBy(desc(savedCarts.createdAt));

    const initialCarts: CartItem[] = rows.map(({ cart, customer, transaction }) => ({
        id: cart.id,
        customerId: cart.customerId,
        customerName: customer ? `${customer.firstName} ${customer.lastName}`.trim() : null,
        customerPhone: customer?.phone ?? null,
        isOccupied: cart.customerId !== null,
        pickUpDate: cart.pickUpDate,
        pickUpTime: cart.pickUpTime,
        returnDate: cart.returnDate,
        returnTime: cart.returnTime,
        pickUpLocation: cart.pickUpLocation,
        returnLocation: cart.returnLocation,
        brandId: cart.brandId,
        vehicleClassId: cart.vehicleClassId,
        couponCode: cart.couponCode,
        manualDiscount: cart.manualDiscount,
        manualDiscountIsPercentage: cart.manualDiscountIsPercentage,
        transactionId: cart.transactionId,
        transactionAmount: transaction?.amount ?? null,
        transactionCurrency: transaction?.currency ?? null,
        transactionStatus: transaction?.status ?? null,
        createdAt: cart.createdAt,
    }));

    return (
        <div className="flex flex-col gap-[1.875rem]">
            <div>
                <h1 className="text-[1.75rem] font-semibold text-[#1A1A1A]">
                    Carts
                </h1>
                <p className="text-[0.9375rem] text-[#7A7A7A]">
                    Review and clean up abandoned or pending reservation carts that have not been assigned to a booking.
                </p>
            </div>

            <CartsList initialCarts={initialCarts} />
        </div>
    );
}
