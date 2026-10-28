import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";

import { auth } from "@/lib/auth/server";
import { db } from "@/db/index";
import {
    billingAddresses,
    customerProfiles,
    neonAuthUsers,
    savedCarts,
} from "@/db/schema";
import {
    lookupHqCustomerByEmail,
    registerHqCustomer,
    updateHqCustomerCountry,
} from "@/lib/hq-api/customers";

/**
 * Booking initiation (Continue to Payment):
 *  1. Resolve the local customer profile (logged-in user, or a guest
 *     Neon auth user looked up — or force-created — by email).
 *  2. Save the billing address (insert or update the latest one).
 *  3. Ensure the customer exists on HQ (lookup by email, else register)
 *     and store the HQ id on the profile.
 *  4. Bind the saved cart to the profile.
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();

        const {
            firstName,
            lastName,
            dateOfBirth,
            email,
            phone,
            country,
            flightNumber,
            flight_number,
            billing,
            reservation,
            cartId,
        } = body;

        // ---- Validate -------------------------------------------------
        const normalizedEmail = String(email ?? "").trim().toLowerCase();

        if (
            !firstName?.trim() ||
            !lastName?.trim() ||
            !dateOfBirth ||
            !normalizedEmail ||
            !phone?.trim() ||
            !country?.trim() ||
            !reservation?.pickUpDate ||
            !reservation?.dropOffDate ||
            !reservation?.pickUpTime ||
            !reservation?.dropOffTime ||
            !reservation?.pickUpLocation ||
            !reservation?.dropOffLocation ||
            !reservation?.vehicleClassId
        ) {
            return NextResponse.json(
                { error: "Missing required booking fields" },
                { status: 400 }
            );
        }

        // ---- 1. Resolve the local profile ------------------------------
        const { data: session } = await auth.getSession();

        let profileId: string;
        let profileHqId: string | null = null;

        if (session?.user) {
            // Logged-in customer: profile keyed by the Neon auth id.
            // A Neon user who never finished the profile step has no row
            // yet — create it from the driver details they just filled in.
            const [profile] = await db
                .select()
                .from(customerProfiles)
                .where(eq(customerProfiles.authUserId, session.user.id))
                .limit(1);

            if (profile) {
                profileId = profile.id;
                profileHqId = profile.hq_id;
            } else {
                const [createdProfile] = await db
                    .insert(customerProfiles)
                    .values({
                        authUserId: session.user.id,
                        firstName: firstName.trim(),
                        lastName: lastName.trim(),
                        dateOfBirth: String(dateOfBirth),
                        phone: phone.trim(),
                    })
                    .returning();

                profileId = createdProfile.id;
            }
        } else {
            // Guest: force-create a Neon auth user so the profile is
            // keyed by the real auth id (not the email) and the guest
            // can sign in with this account later.
            let guestAuthUserId: string | null = null;

            // Repeat guest (or an email that already registered): reuse
            // the existing Neon user instead of failing the create call.
            const [existingNeonUser] = await db
                .select({ id: neonAuthUsers.id })
                .from(neonAuthUsers)
                .where(eq(neonAuthUsers.email, normalizedEmail))
                .limit(1);

            if (existingNeonUser) {
                guestAuthUserId = existingNeonUser.id;
            } else {
                const createRes = await fetch(
                    `${request.nextUrl.origin}/api/auth/admin-create-user`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                            email: normalizedEmail,
                            firstName: firstName.trim(),
                            lastName: lastName.trim(),
                        }),
                    }
                );

                const createData = await createRes
                    .json()
                    .catch(() => null);

                if (!createRes.ok || !createData?.user?.id) {
                    return NextResponse.json(
                        {
                            error: "Failed to create guest account",
                            details: createData,
                        },
                        { status: 500 }
                    );
                }

                guestAuthUserId = String(createData.user.id);
            }

            const [existingProfile] = await db
                .select()
                .from(customerProfiles)
                .where(eq(customerProfiles.authUserId, guestAuthUserId))
                .limit(1);

            if (existingProfile) {
                profileId = existingProfile.id;
                profileHqId = existingProfile.hq_id;
            } else {
                const [createdProfile] = await db
                    .insert(customerProfiles)
                    .values({
                        authUserId: guestAuthUserId,
                        firstName: firstName.trim(),
                        lastName: lastName.trim(),
                        dateOfBirth: String(dateOfBirth),
                        phone: phone.trim(),
                    })
                    .returning();

                profileId = createdProfile.id;
            }
        }

        // ---- 2. Save the billing address (if provided) -----------------
        if (
            billing?.country?.trim() &&
            billing?.address?.trim() &&
            billing?.city?.trim() &&
            billing?.state?.trim() &&
            billing?.zip?.trim()
        ) {
            const [existingBilling] = await db
                .select()
                .from(billingAddresses)
                .where(eq(billingAddresses.customerId, profileId))
                .orderBy(desc(billingAddresses.createdAt))
                .limit(1);

            const billingValues = {
                country: billing.country.trim(),
                address: billing.address.trim(),
                addressSecondary: billing.addressSecondary?.trim() || null,
                city: billing.city.trim(),
                state: billing.state.trim(),
                zip: billing.zip.trim(),
                companyName: billing.companyName?.trim() || null,
            };

            if (existingBilling) {
                await db
                    .update(billingAddresses)
                    .set(billingValues)
                    .where(eq(billingAddresses.id, existingBilling.id));
            } else {
                await db.insert(billingAddresses).values({
                    customerId: profileId,
                    ...billingValues,
                });
            }
        }

        // ---- 3. Ensure the customer exists on HQ -----------------------
        let hqCustomerId = profileHqId ? Number(profileHqId) : null;
        const resolvedCountry = country?.trim() || billing?.country?.trim() || null;

        if (!hqCustomerId) {
            const lookup = await lookupHqCustomerByEmail(normalizedEmail);

            if (lookup.exists && lookup.hqCustomerId) {
                hqCustomerId = lookup.hqCustomerId;
                if (resolvedCountry) {
                    await updateHqCustomerCountry(hqCustomerId, resolvedCountry);
                }
            } else {
                hqCustomerId = await registerHqCustomer({
                    pickUpDate: String(reservation.pickUpDate),
                    pickUpTime: String(reservation.pickUpTime),
                    dropOffDate: String(reservation.dropOffDate),
                    dropOffTime: String(reservation.dropOffTime),
                    pickUpLocation: String(reservation.pickUpLocation),
                    dropOffLocation: String(reservation.dropOffLocation),
                    vehicleClassId: Number(reservation.vehicleClassId),

                    firstName: firstName.trim(),
                    lastName: lastName.trim(),
                    email: normalizedEmail,
                    street: billing?.address?.trim() || null,
                    city: billing?.city?.trim() || null,
                    zip: billing?.zip?.trim() || null,
                    country: resolvedCountry,
                    dateOfBirth: String(dateOfBirth),
                    phone: phone.trim(),
                });
            }

            await db
                .update(customerProfiles)
                .set({ hq_id: String(hqCustomerId) })
                .where(eq(customerProfiles.id, profileId));
        } else if (resolvedCountry) {
            await updateHqCustomerCountry(hqCustomerId, resolvedCountry);
        }

        // ---- 4. Bind the saved cart to the profile ----------------------
        if (cartId) {
            const flightNum = (flightNumber || flight_number ? String(flightNumber || flight_number).trim() : null);
            await db
                .update(savedCarts)
                .set({
                    customerId: profileId,
                    ...(flightNum ? { flightNumber: flightNum } : {}),
                })
                .where(eq(savedCarts.id, String(cartId)));
        }

        return NextResponse.json(
            {
                success: true,
                profileId,
                hqCustomerId,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Booking initiation failed:", error);

        return NextResponse.json(
            {
                success: false,
                error:
                    error instanceof Error
                        ? error.message
                        : "Request Failed",
            },
            { status: 500 }
        );
    }
}
