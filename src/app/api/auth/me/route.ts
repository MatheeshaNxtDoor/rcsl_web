import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";

import { auth } from "@/lib/auth/server";
import { db } from "@/db/index";
import { billingAddresses, customerProfiles } from "@/db/schema";

// GET — current session user + their profile + latest billing address.
// Used to prefill the driver-details form on the review step.
export async function GET() {
    try {
        const { data: session } = await auth.getSession();

        if (!session?.user) {
            return NextResponse.json(
                { error: "Not authenticated" },
                { status: 401 }
            );
        }

        const [profile] = await db
            .select()
            .from(customerProfiles)
            .where(eq(customerProfiles.authUserId, session.user.id))
            .limit(1);

        let billingAddress = null;

        if (profile) {
            const [billing] = await db
                .select()
                .from(billingAddresses)
                .where(eq(billingAddresses.customerId, profile.id))
                .orderBy(desc(billingAddresses.createdAt))
                .limit(1);

            billingAddress = billing ?? null;
        }

        return NextResponse.json(
            {
                success: true,
                user: {
                    id: session.user.id,
                    email: session.user.email,
                },
                profile: profile ?? null,
                billingAddress,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error whilist fetching the current user:", error);

        return NextResponse.json(
            {
                success: false,
                error: "Request Failed",
            },
            { status: 500 }
        );
    }
}
