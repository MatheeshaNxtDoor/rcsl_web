import { NextRequest, NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";

import { auth } from "@/lib/auth/server";
import { db } from "@/db/index";
import {
    bookings,
    cartAdditionalCharges,
    customerProfiles,
    onlineCheckIns,
    savedCarts,
    whitelistPackageCategories,
} from "@/db/schema";

const HQ_URL = process.env.RESERVATION_API_URL!;
const HQ_KEY = process.env.RESERVATION_API_KEY!;

// Only the fields the booking details page reads from the HQ reservation payload.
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
            currency?: string;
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
 * GET /api/bookings/[booking_id]
 *
 * One booking for the session user: booking + saved cart + additional charges.
 * Local charge rows only hold the HQ charge id and quantity, so the HQ
 * reservation fills in the names, prices and totals. A booking whose HQ
 * fetch fails is still returned, falling back to the saved cart data.
 */
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ booking_id: string }> }
) {
    try {
        const { booking_id } = await params;

        const { data: session } = await auth.getSession();

        if (!session?.user) {
            return NextResponse.json(
                { error: "Not authenticated" },
                { status: 401 }
            );
        }

        const [profile] = await db
            .select({ id: customerProfiles.id })
            .from(customerProfiles)
            .where(eq(customerProfiles.authUserId, session.user.id))
            .limit(1);

        if (!profile) {
            return NextResponse.json(
                { error: "Not authenticated" },
                { status: 401 }
            );
        }

        // Guard before the query — a malformed uuid would make Postgres throw.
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
            .where(
                and(
                    eq(bookings.id, booking_id),
                    eq(savedCarts.customerId, profile.id)
                )
            )
            .limit(1);

        if (!row) {
            return NextResponse.json(
                { success: false, error: "Booking not found" },
                { status: 404 }
            );
        }

        const { booking, cart } = row;

        const chargeRows = await db
            .select({
                additionalChargeId: cartAdditionalCharges.additionalChargeId,
                quantity: cartAdditionalCharges.quantity,
            })
            .from(cartAdditionalCharges)
            .where(eq(cartAdditionalCharges.cartId, cart.id));

        const whitelistedRows = await db
            .select({
                categoryId: whitelistPackageCategories.categoryId,
            })
            .from(whitelistPackageCategories)
            .where(ne(whitelistPackageCategories.whitelistInactive, true));

        const whitelistedCategoryIds = new Set(
            whitelistedRows.map((row) => Number(row.categoryId))
        );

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
        const vehiclePrice = hqData?.data?.selected_vehicle_class?.price;
        const hqCharges =
            hqData?.data?.selected_additional_charges ?? [];

        // Local rows drive the list; HQ fills in name/price by charge id.
        // Charges whose HQ category is not whitelisted are never returned.
        const hqChargesById = new Map(
            hqCharges.map((charge) => [charge.id, charge])
        );

        const additionalCharges = chargeRows
            .filter((charge) => {
                const categoryId =
                    hqChargesById.get(charge.additionalChargeId)
                        ?.additional_charge_category?.id;

                return (
                    categoryId !== undefined &&
                    whitelistedCategoryIds.has(categoryId)
                );
            })
            .map((charge) => {
                const hq = hqChargesById.get(charge.additionalChargeId);

                return {
                    id: charge.additionalChargeId,
                    name: hq?.label ?? null,
                    categoryId:
                        hq?.additional_charge_category?.id ?? null,
                    category: hq?.additional_charge_category?.label?.en ?? null,
                    quantity: hq?.selected_quantity ?? charge.quantity,
                    chargeType: hq?.charge_type ?? null,
                    mandatory: (hq?.mandatory?.length ?? 0) > 0,
                    selected: hq?.selected ?? true,
                    shortDescription: hq?.short_description ?? null,
                    unitPrice: hq?.base_price ?? null,
                    totalPrice: hq?.total_price ?? null,
                };
            });

        const applicableTaxes = (
            hqData?.data?.applicable_taxes ?? []
        ).map((tax) => ({
            name: tax.name ?? null,
            basePrice: tax.base_price ?? null,
            chargeType: tax.charge_type ?? null,
            totalAmount: tax.total_amount ?? null,
        }));

        // Online check-in status for this booking — null when no
        // check-in has been started yet.
        const [checkIn] = await db
            .select({ status: onlineCheckIns.status })
            .from(onlineCheckIns)
            .where(eq(onlineCheckIns.bookingId, booking.id))
            .limit(1);

        return NextResponse.json(
            {
                success: true,
                booking: {
                    id: booking.id,
                    bookingNumber: booking.bookingNumber ?? null,
                    status: reservation?.status ?? booking.status ?? "confirmed",
                    platform: booking.platform ?? "rcsl_web",
                    checkInStatus: checkIn?.status ?? null,
                    vehicleName:
                        vehicleClass?.label ??
                        fleetVehicleClass?.label_for_website?.en ??
                        fleetVehicleClass?.name ??
                        null,
                    vehicleImage:
                        vehicleClass?.image ??
                        fleetVehicleClass?.public_image_link ??
                        null,
                    vehicleDescription:
                        vehicleClass?.short_description ?? null,
                    seats: fleetVehicleClass?.seats ?? null,
                    bags: fleetVehicleClass?.bags ?? null,
                    luggageCapacity: fleetVehicleClass?.bags ?? null,
                    doors: fleetVehicleClass?.doors ?? null,
                    airConditioning:
                        fleetVehicleClass?.air_conditioning ?? null,
                    transmission:
                        fleetVehicleClass?.transmission_type ?? null,
                    engineType: fleetVehicleClass?.engine_type ?? null,
                    pickUpLocation:
                        reservation?.pick_up_location_label ?? null,
                    returnLocation:
                        reservation?.return_location_label ?? null,
                    pickUpDate:
                        cart.pickUpDate ??
                        reservation?.pick_up_date?.slice(0, 10),
                    pickUpTime: cart.pickUpTime ?? reservation?.pick_up_time,
                    returnDate:
                        cart.returnDate ??
                        reservation?.return_date?.slice(0, 10),
                    returnTime: cart.returnTime ?? reservation?.return_time,
                    publicLink: reservation?.public_link ?? null,
                    totalDays:
                        vehiclePrice?.total_days ??
                        reservation?.total_days ??
                        null,
                    vehiclePrice: vehiclePrice?.base_price ?? null,
                    vehicleDailyPrice:
                        vehiclePrice?.details?.[0]?.base_daily_price ?? null,
                    taxesAmount: reservation?.taxes_amount ?? null,
                    totalAmount: reservation?.total_price ?? null,
                    // Always Uppercase the Currency
                    currency: (reservation?.currency ?? 'USD').toUpperCase(),
                    outstandingBalance:
                        hqData?.data?.total?.outstanding_balance ?? null,
                    totalPaid: hqData?.data?.total?.total_paid ?? null,
                    additionalCharges,
                    applicableTaxes,
                },
                cart,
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
