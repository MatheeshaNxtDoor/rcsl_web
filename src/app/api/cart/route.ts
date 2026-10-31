import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { auth } from "@/lib/auth/server";
import { db } from "@/db/index";
import { cartAdditionalCharges, customerProfiles, savedCarts } from "@/db/schema";

type ChargeInput = {
    id: number;
    quantity: number;
};

// Links the cart to the customer's profile when logged in (null for guests)
async function getCustomerProfileId(): Promise<string | null> {
    try {
        const { data: session } = await auth.getSession();

        if (!session?.user) return null;

        const [profile] = await db
            .select({ id: customerProfiles.id })
            .from(customerProfiles)
            .where(eq(customerProfiles.authUserId, session.user.id))
            .limit(1);

        return profile?.id ?? null;
    } catch {
        return null;
    }
}

// POST — create a new cart, or update it when cart_id is provided.
// Body: criteria + vehicle_class_id + additional_charges [{id, quantity}]
// + optional coupon_code / cart_id.
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();

        const {
            cart_id,
            pick_up_date,
            drop_off_date,
            pick_up_time,
            drop_off_time,
            pick_up_location,
            drop_off_location,
            vehicle_class_id,
            additional_charges,
            coupon_code,
            limited_mileage,
            flight_number,
        } = body;

        if (
            !pick_up_date ||
            !drop_off_date ||
            !pick_up_time ||
            !drop_off_time ||
            !pick_up_location ||
            !drop_off_location ||
            !vehicle_class_id
        ) {
            return NextResponse.json(
                { error: "Missing required reservation fields" },
                { status: 400 }
            );
        }

        const customerId = await getCustomerProfileId();

        const cartValues = {
            customerId,
            pickUpDate: String(pick_up_date),
            pickUpTime: String(pick_up_time),
            returnDate: String(drop_off_date),
            returnTime: String(drop_off_time),
            pickUpLocation: Number(pick_up_location),
            returnLocation: Number(drop_off_location),
            brandId: 1,
            vehicleClassId: Number(vehicle_class_id),
            couponCode: coupon_code ? String(coupon_code) : null,
            limitedMileage: limited_mileage ? true : false,
            ...(flight_number !== undefined
                ? { flightNumber: flight_number ? String(flight_number).trim() : null }
                : {}),
        };

        let cartId: string;

        if (cart_id) {
            // Existing cart — check ownership before updating
            const [existingCart] = await db
                .select({
                    id: savedCarts.id,
                    customerId: savedCarts.customerId,
                })
                .from(savedCarts)
                .where(eq(savedCarts.id, String(cart_id)))
                .limit(1);

            if (!existingCart) {
                return NextResponse.json(
                    { error: "Cart not found" },
                    { status: 404 }
                );
            }

            // If the cart has an attached user_id, verify that the session user owns it
            if (existingCart.customerId) {
                if (!customerId || customerId !== existingCart.customerId) {
                    return NextResponse.json(
                        { error: "Unauthorized: You do not own this cart" },
                        { status: 403 }
                    );
                }
            }

            const [updated] = await db
                .update(savedCarts)
                .set(cartValues)
                .where(eq(savedCarts.id, String(cart_id)))
                .returning({ id: savedCarts.id });

            cartId = updated.id;

            await db
                .delete(cartAdditionalCharges)
                .where(eq(cartAdditionalCharges.cartId, cartId));
        } else {
            const [created] = await db
                .insert(savedCarts)
                .values(cartValues)
                .returning({ id: savedCarts.id });

            cartId = created.id;
        }

        // Replace the charge rows with the current selection
        if (Array.isArray(additional_charges) && additional_charges.length > 0) {
            await db.insert(cartAdditionalCharges).values(
                additional_charges.map((charge: ChargeInput) => ({
                    cartId,
                    additionalChargeId: Number(charge.id),
                    quantity: Number(charge.quantity) || 1,
                }))
            );
        }

        return NextResponse.json(
            {
                success: true,
                cartId,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error whilist saving the Cart:", error);

        return NextResponse.json(
            {
                success: false,
                error: "Request Failed",
            },
            { status: 500 }
        );
    }
}

// GET — fetch a cart + its charges by id (used to restore after OAuth return)
export async function GET(request: NextRequest) {
    try {
        const cartId = request.nextUrl.searchParams.get("id");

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

        if (!cart) {
            return NextResponse.json(
                { error: "Cart not found" },
                { status: 404 }
            );
        }

        // If the cart has an attached user_id, verify that the session user owns it
        if (cart.customerId) {
            const customerId = await getCustomerProfileId();

            if (!customerId || customerId !== cart.customerId) {
                return NextResponse.json(
                    { error: "Unauthorized: You do not own this cart" },
                    { status: 403 }
                );
            }
        }

        const charges = await db
            .select({
                additionalChargeId: cartAdditionalCharges.additionalChargeId,
                quantity: cartAdditionalCharges.quantity,
            })
            .from(cartAdditionalCharges)
            .where(eq(cartAdditionalCharges.cartId, cartId));

        return NextResponse.json(
            {
                success: true,
                cart,
                additionalCharges: charges,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error whilist fetching the Cart:", error);

        return NextResponse.json(
            {
                success: false,
                error: "Request Failed",
            },
            { status: 500 }
        );
    }
}
