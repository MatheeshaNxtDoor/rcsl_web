import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { db } from "@/db/index";
import { bookings, savedCarts } from "@/db/schema";

const HQ_URL = process.env.RESERVATION_API_URL!;
const HQ_KEY = process.env.RESERVATION_API_KEY!;

// Minimal HQ types for the fields this route uses.
type HqReservationResponse = {
    data?: {
        reservation?: {
            status?: string;
            pick_up_date?: string;
            return_date?: string;
            pick_up_time?: string;
            return_time?: string;
        };
        selected_vehicle_class?: {
            vehicle_class?: {
                label?: string;
                image?: string;
            };
        };
    };
};

const UUID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * GET /api/bookings/unauth/[booking_id]
 *
 * Public, unauthenticated endpoint that returns a limited subset of
 * booking details — no prices, no personal data, no locations.
 */
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ booking_id: string }> }
) {
    try {
        const { booking_id } = await params;

        if (!UUID_RE.test(booking_id)) {
            return NextResponse.json(
                { success: false, error: "Booking not found" },
                { status: 404 }
            );
        }

        const [row] = await db
            .select({ booking: bookings, cart: savedCarts })
            .from(bookings)
            .innerJoin(savedCarts, eq(bookings.cartId, savedCarts.id))
            .where(eq(bookings.id, booking_id))
            .limit(1);

        if (!row) {
            return NextResponse.json(
                { success: false, error: "Booking not found" },
                { status: 404 }
            );
        }

        const { booking, cart } = row;

        // Enrich with HQ data for vehicle details and schedule.
        let hqData: HqReservationResponse | null = null;

        if (booking.hq_id) {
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

                if (hqResponse.ok) {
                    hqData = await hqResponse.json();
                }
            } catch {
                // HQ unreachable — fall back to local data below.
            }
        }

        const reservation = hqData?.data?.reservation;
        const vehicleClass =
            hqData?.data?.selected_vehicle_class?.vehicle_class;

        return NextResponse.json(
            {
                success: true,
                booking: {
                    id: booking.id,
                    bookingNumber: booking.bookingNumber ?? null,
                    status: reservation?.status ?? booking.status ?? "confirmed",
                    platform: booking.platform ?? "rcsl_web",
                    vehicleName: vehicleClass?.label ?? null,
                    vehicleImage: vehicleClass?.image ?? null,
                    pickUpDate:
                        reservation?.pick_up_date?.slice(0, 10) ??
                        cart.pickUpDate,
                    pickUpTime: reservation?.pick_up_time ?? cart.pickUpTime,
                },
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error while fetching the booking:", error);

        return NextResponse.json(
            {
                success: false,
                error: "Request Failed",
            },
            { status: 500 }
        );
    }
}
