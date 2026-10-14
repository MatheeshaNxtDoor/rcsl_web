import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";

import { auth } from "@/lib/auth/server";
import { db } from "@/db/index";
import { billingAddresses, customerProfiles } from "@/db/schema";

type BillingAddressValues = {
    country: string;
    address: string;
    addressSecondary: string | null;
    city: string;
    state: string;
    zip: string;
    companyName: string | null;
};

// Normalizes the submitted form body to DB shape. Optional text columns are
// stored as null when left blank, matching how other routes write this table.
function parseBillingAddress(
    body: unknown
): { ok: true; values: BillingAddressValues } | { ok: false; error: string } {
    const {
        country,
        address,
        addressSecondary,
        city,
        state,
        zip,
        companyName,
    } = (body ?? {}) as Record<string, unknown>;

    const values: BillingAddressValues = {
        country: String(country ?? "").trim(),
        address: String(address ?? "").trim(),
        addressSecondary: String(addressSecondary ?? "").trim() || null,
        city: String(city ?? "").trim(),
        state: String(state ?? "").trim(),
        zip: String(zip ?? "").trim(),
        companyName: String(companyName ?? "").trim() || null,
    };

    if (
        !values.country ||
        !values.address ||
        !values.city ||
        !values.state ||
        !values.zip
    ) {
        return {
            ok: false,
            error: "Country, address, city, state, and ZIP are required.",
        };
    }

    return { ok: true, values };
}

// Resolves the customer profile of the signed-in user. Every write on this
// table hangs off the profile id, so a missing profile fails the request.
async function getOwnCustomerProfile() {
    const { data: session } = await auth.getSession();

    if (!session?.user) {
        return {
            profile: null,
            response: NextResponse.json(
                { error: "Not authenticated" },
                { status: 401 }
            ),
        };
    }

    const [profile] = await db
        .select({ id: customerProfiles.id })
        .from(customerProfiles)
        .where(eq(customerProfiles.authUserId, session.user.id))
        .limit(1);

    if (!profile) {
        return {
            profile: null,
            response: NextResponse.json(
                { error: "Customer profile not found." },
                { status: 404 }
            ),
        };
    }

    return { profile, response: null };
}

// POST — create (or, on a duplicate submit, update) the customer's billing
// address. Same "latest row per customer" rule the booking flow uses.
export async function POST(request: Request) {
    try {
        const { profile, response: errorResponse } =
            await getOwnCustomerProfile();

        if (!profile) {
            return errorResponse;
        }

        const body = await request.json();
        const parsed = parseBillingAddress(body);

        if (!parsed.ok) {
            return NextResponse.json({ error: parsed.error }, { status: 400 });
        }

        const [existing] = await db
            .select({ id: billingAddresses.id })
            .from(billingAddresses)
            .where(eq(billingAddresses.customerId, profile.id))
            .orderBy(desc(billingAddresses.createdAt))
            .limit(1);

        let billingAddress;

        if (existing) {
            const [updated] = await db
                .update(billingAddresses)
                .set(parsed.values)
                .where(eq(billingAddresses.id, existing.id))
                .returning();

            billingAddress = updated;
        } else {
            const [inserted] = await db
                .insert(billingAddresses)
                .values({ customerId: profile.id, ...parsed.values })
                .returning();

            billingAddress = inserted;
        }

        return NextResponse.json(
            { success: true, billingAddress },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error while saving the billing address:", error);

        return NextResponse.json(
            { success: false, error: "Request Failed" },
            { status: 500 }
        );
    }
}

// PATCH — update the customer's existing billing address. When an id is sent
// it must belong to the signed-in customer, so one account can never edit
// another customer's row.
export async function PATCH(request: Request) {
    try {
        const { profile, response: errorResponse } =
            await getOwnCustomerProfile();

        if (!profile) {
            return errorResponse;
        }

        const body = await request.json();
        const parsed = parseBillingAddress(body);

        if (!parsed.ok) {
            return NextResponse.json({ error: parsed.error }, { status: 400 });
        }

        const addressId = String(
            (body as { id?: unknown })?.id ?? ""
        ).trim();

        const [existing] = await db
            .select({ id: billingAddresses.id })
            .from(billingAddresses)
            .where(
                addressId
                    ? and(
                          eq(billingAddresses.id, addressId),
                          eq(billingAddresses.customerId, profile.id)
                      )
                    : eq(billingAddresses.customerId, profile.id)
            )
            .orderBy(desc(billingAddresses.createdAt))
            .limit(1);

        if (!existing) {
            return NextResponse.json(
                { error: "Billing address not found." },
                { status: 404 }
            );
        }

        const [billingAddress] = await db
            .update(billingAddresses)
            .set(parsed.values)
            .where(eq(billingAddresses.id, existing.id))
            .returning();

        return NextResponse.json(
            { success: true, billingAddress },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error while saving the billing address:", error);

        return NextResponse.json(
            { success: false, error: "Request Failed" },
            { status: 500 }
        );
    }
}
