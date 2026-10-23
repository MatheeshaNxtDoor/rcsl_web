import type { Metadata } from "next";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
    bookings,
    customerProfiles,
    neonAuthUsers,
    onlineCheckInDocuments,
    onlineCheckIns,
    savedCarts,
} from "@/db/schema";
import CheckInsList, { CheckInItem } from "@/components/sections/Admin/CheckInsList";

export const metadata: Metadata = {
    title: "Online Check-ins",
};

export default async function AdminCheckInsPage() {
    // Select all online check-ins with booking, cart, customer, and auth user details
    const rows = await db
        .select({
            checkIn: onlineCheckIns,
            booking: bookings,
            cart: savedCarts,
            customer: customerProfiles,
            user: neonAuthUsers,
        })
        .from(onlineCheckIns)
        .innerJoin(bookings, eq(onlineCheckIns.bookingId, bookings.id))
        .innerJoin(savedCarts, eq(bookings.cartId, savedCarts.id))
        .leftJoin(customerProfiles, eq(savedCarts.customerId, customerProfiles.id))
        .leftJoin(neonAuthUsers, sql`${customerProfiles.authUserId} = ${neonAuthUsers.id}::text`)
        .orderBy(desc(onlineCheckIns.createdAt));

    const checkInIds = rows.map((r) => r.checkIn.id);

    // Fetch all documents for these check-ins
    const docs = checkInIds.length > 0
        ? await db
              .select()
              .from(onlineCheckInDocuments)
              .where(inArray(onlineCheckInDocuments.onlineCheckInId, checkInIds))
              .orderBy(desc(onlineCheckInDocuments.createdAt))
        : [];

    // Group documents by checkInId
    const docsByCheckInId = new Map<string, typeof docs>();
    for (const doc of docs) {
        if (!doc.onlineCheckInId) continue;
        const list = docsByCheckInId.get(doc.onlineCheckInId) ?? [];
        list.push(doc);
        docsByCheckInId.set(doc.onlineCheckInId, list);
    }

    const initialCheckIns: CheckInItem[] = rows.map(({ checkIn, booking, cart, customer, user }) => {
        const checkInDocs = docsByCheckInId.get(checkIn.id) ?? [];

        return {
            id: checkIn.id,
            status: checkIn.status,
            createdAt: checkIn.createdAt,
            booking: {
                id: booking.id,
                bookingNumber: booking.bookingNumber,
                status: booking.status,
            },
            cart: {
                pickUpDate: cart.pickUpDate,
                pickUpTime: cart.pickUpTime,
                returnDate: cart.returnDate,
                returnTime: cart.returnTime,
                pickUpLocation: cart.pickUpLocation,
                returnLocation: cart.returnLocation,
            },
            customer: customer
                ? {
                      id: customer.id,
                      firstName: customer.firstName,
                      lastName: customer.lastName,
                      email: user?.email ?? null,
                      phone: customer.phone,
                  }
                : null,
            documents: checkInDocs.map((d) => ({
                id: d.id,
                documentType: d.documentType,
                hqId: d.hqId,
                publicLink: d.publicLink,
                status: d.status,
                rejectedReason: d.rejectedReason,
                approvedAt: d.approvedAt,
                rejectedAt: d.rejectedAt,
                createdAt: d.createdAt,
                updatedAt: d.updatedAt,
            })),
        };
    });

    return <CheckInsList initialCheckIns={initialCheckIns} />;
}
