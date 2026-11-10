import { NextRequest, NextResponse } from "next/server";
import { eq, desc } from "drizzle-orm";

import { db } from "@/db/index";
import {
    billingAddresses,
    bookings,
    customerProfiles,
    savedCarts,
} from "@/db/schema";

const HQ_URL = process.env.RESERVATION_API_URL!;
const HQ_KEY = process.env.RESERVATION_API_KEY!;

const UUID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type AddressValues = {
    address: string;
    addressSecondary?: string | null;
    city: string;
    state: string;
    zip: string;
    country: string;
};

/**
 * Helper to update HQ contact address
 */
async function syncHqCustomerAddress(
    customerHqId: number | string,
    values: AddressValues
) {
    if (!customerHqId || !HQ_URL || !HQ_KEY) return;

    try {
        const formData = new FormData();


        formData.append("field_193", values.address);
        formData.append("field_194", values.addressSecondary ?? '');
        formData.append("field_195", values.city);
        formData.append("field_196", values.state);
        formData.append("field_198", values.zip);
        formData.append("field_62", values.country);

        await fetch(
            `${HQ_URL}/contacts/categories/3/contacts/${customerHqId}`,
            {
                method: "PUT",
                headers: {
                    "Authorization": `Basic ${HQ_KEY}`,
                },
                body: formData,
            }
        );
    } catch (err) {
        console.error("Failed to sync customer address to HQ:", err);
    }
}

/**
 * GET /api/bookings/[booking_id]/address
 *
 * Retrieves the current customer address for the booking.
 * Works for both authenticated and guest users.
 */
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ booking_id: string }> }
) {
    try {
        const { booking_id } = await params;

        if (!UUID_RE.test(booking_id)) {
            return NextResponse.json(
                { success: false, error: "Invalid booking ID" },
                { status: 400 }
            );
        }

        const [row] = await db
            .select({
                bookingId: bookings.id,
                customerId: customerProfiles.id,
                customerHqId: customerProfiles.hq_id,
            })
            .from(bookings)
            .innerJoin(savedCarts, eq(bookings.cartId, savedCarts.id))
            .innerJoin(
                customerProfiles,
                eq(savedCarts.customerId, customerProfiles.id)
            )
            .where(eq(bookings.id, booking_id))
            .limit(1);

        if (!row) {
            return NextResponse.json(
                { success: false, error: "Booking or customer not found" },
                { status: 404 }
            );
        }

        // Only 1 address allowed per customer: retrieve the latest
        const [address] = await db
            .select()
            .from(billingAddresses)
            .where(eq(billingAddresses.customerId, row.customerId))
            .orderBy(desc(billingAddresses.createdAt))
            .limit(1);

        const hasCompleteAddress = Boolean(
            address?.address?.trim() &&
            address?.city?.trim() &&
            address?.state?.trim() &&
            address?.zip?.trim() &&
            address?.country?.trim()
        );

        return NextResponse.json(
            {
                success: true,
                address: address ?? null,
                hasCompleteAddress,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error fetching booking customer address:", error);
        return NextResponse.json(
            { success: false, error: "Failed to fetch address" },
            { status: 500 }
        );
    }
}

/**
 * POST /api/bookings/[booking_id]/address
 *
 * Creates or updates the customer's home address (Only 1 address per customer).
 * Syncs with HQ contact if hq_id exists.
 */
export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ booking_id: string }> }
) {
    try {
        const { booking_id } = await params;

        if (!UUID_RE.test(booking_id)) {
            return NextResponse.json(
                { success: false, error: "Invalid booking ID" },
                { status: 400 }
            );
        }

        const body = await request.json();
        const address = String(body?.address ?? "").trim();
        const addressSecondary = String(body?.addressSecondary ?? "").trim() || null;
        const city = String(body?.city ?? "").trim();
        const state = String(body?.state ?? "").trim();
        const zip = String(body?.zip ?? "").trim();
        const country = String(body?.country ?? "").trim().toLowerCase();

        if (!address || !city || !state || !zip || !country) {
            return NextResponse.json(
                {
                    success: false,
                    error: "Street address, city, state, zip, and country are required.",
                },
                { status: 400 }
            );
        }

        // Resolve customer from booking
        const [row] = await db
            .select({
                bookingId: bookings.id,
                customerId: customerProfiles.id,
                customerHqId: customerProfiles.hq_id,
            })
            .from(bookings)
            .innerJoin(savedCarts, eq(bookings.cartId, savedCarts.id))
            .innerJoin(
                customerProfiles,
                eq(savedCarts.customerId, customerProfiles.id)
            )
            .where(eq(bookings.id, booking_id))
            .limit(1);

        if (!row) {
            return NextResponse.json(
                { success: false, error: "Booking or customer not found" },
                { status: 404 }
            );
        }

        const values = {
            address,
            addressSecondary,
            city,
            state,
            zip,
            country,
        };

        // Check for existing address (only 1 address per customer)
        const [existing] = await db
            .select({ id: billingAddresses.id })
            .from(billingAddresses)
            .where(eq(billingAddresses.customerId, row.customerId))
            .orderBy(desc(billingAddresses.createdAt))
            .limit(1);

        let savedRecord;

        if (existing) {
            const [updated] = await db
                .update(billingAddresses)
                .set(values)
                .where(eq(billingAddresses.id, existing.id))
                .returning();
            savedRecord = updated;
        } else {
            const [inserted] = await db
                .insert(billingAddresses)
                .values({
                    customerId: row.customerId,
                    ...values,
                })
                .returning();
            savedRecord = inserted;
        }

        // Sync with HQ if customer has an HQ ID
        if (row.customerHqId) {
            await syncHqCustomerAddress(row.customerHqId, values);
        }

        return NextResponse.json(
            {
                success: true,
                message: "Address saved successfully",
                address: savedRecord,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error saving booking customer address:", error);
        return NextResponse.json(
            { success: false, error: "Failed to save address" },
            { status: 500 }
        );
    }
}
