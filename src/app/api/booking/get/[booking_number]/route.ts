import { db } from "@/db/index";
import { bookings } from "@/db/schema";
import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ booking_number: string }> }
) {
    try {
        const { booking_number } = await params;
        // Query the Booking table and return bookingId
        const [row] = await db
            .select({
                bookingId: bookings.id,
            })
            .from(bookings)
            .where(eq(bookings.bookingNumber, booking_number))

        if (!row) {
            return NextResponse.json(
                { error: "Booking not found" },
                { status: 404 }
            );
        }

        return NextResponse.json({ bookingId: row.bookingId });

    } catch (error) {
        console.error("Error fetching booking ID:", error);

        return NextResponse.json(
            { error: "Failed to fetch booking ID" },
            { status: 500 }
        );
    }
}