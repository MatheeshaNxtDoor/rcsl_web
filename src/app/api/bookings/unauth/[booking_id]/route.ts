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

type FleetVehicleClassResponse = {
    fleets_vehicle_class?: {
        id?: number;
        brand_id?: number;
        name?: string;
        label_for_website?: {
            en?: string;
            es?: string;
            pt?: string;
        };
        seats?: number;
        bags?: number;
        doors?: number;
        air_conditioning?: boolean;
        transmission_type?: string;
        engine_type?: string;
        public_image_link?: string;
        similar_vehicle_name?: string;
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

        let hqData: HqReservationResponse | null = null;
        let fleetVehicleClass:
            | FleetVehicleClassResponse["fleets_vehicle_class"]
            | null = null;

        const vehicleClassId = cart.vehicleClassId;

        const hqFetch = booking.hq_id
            ? fetch(`${HQ_URL}/car-rental/reservations/${booking.hq_id}`, {
                  headers: {
                      Authorization: `Basic ${HQ_KEY}`,
                  },
                  cache: "no-store",
              })
                  .then(async (res) =>
                      res.ok
                          ? ((await res.json()) as HqReservationResponse)
                          : null
                  )
                  .catch(() => null)
            : Promise.resolve(null);

        const fleetFetch = vehicleClassId
            ? fetch(`${HQ_URL}/fleets/vehicle-classes/${vehicleClassId}`, {
                  headers: {
                      Authorization: `Basic ${HQ_KEY}`,
                      Accept: "application/json",
                  },
                  cache: "no-store",
              })
                  .then(async (res) =>
                      res.ok
                          ? ((await res.json()) as FleetVehicleClassResponse)
                          : null
                  )
                  .catch(() => null)
            : Promise.resolve(null);

        const [hqResult, fleetResult] = await Promise.all([
            hqFetch,
            fleetFetch,
        ]);

        if (hqResult) {
            hqData = hqResult;
        }

        if (fleetResult?.fleets_vehicle_class) {
            fleetVehicleClass = fleetResult.fleets_vehicle_class;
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
                    vehicleName:
                        vehicleClass?.label ??
                        fleetVehicleClass?.label_for_website?.en ??
                        fleetVehicleClass?.name ??
                        null,
                    vehicleImage:
                        vehicleClass?.image ??
                        fleetVehicleClass?.public_image_link ??
                        null,
                    seats: fleetVehicleClass?.seats ?? null,
                    bags: fleetVehicleClass?.bags ?? null,
                    luggageCapacity: fleetVehicleClass?.bags ?? null,
                    doors: fleetVehicleClass?.doors ?? null,
                    airConditioning:
                        fleetVehicleClass?.air_conditioning ?? null,
                    transmission:
                        fleetVehicleClass?.transmission_type ?? null,
                    engineType: fleetVehicleClass?.engine_type ?? null,
                    pickUpDate:
                        cart.pickUpDate ??
                        reservation?.pick_up_date?.slice(0, 10),
                    pickUpTime: cart.pickUpTime ?? reservation?.pick_up_time,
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
