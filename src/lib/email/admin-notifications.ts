import * as React from "react";
import { eq } from "drizzle-orm";
import { Resend } from "resend";

import { db } from "@/db";
import { neonAuthUsers } from "@/db/schema";

/**
 * Returns the public base URL of the site, ensuring https:// protocol.
 */
export function getBaseUrl(origin?: string): string {
    if (process.env.PUBLIC_DOMAIN) {
        return process.env.PUBLIC_DOMAIN.startsWith("http")
            ? process.env.PUBLIC_DOMAIN
            : `https://${process.env.PUBLIC_DOMAIN}`;
    }
    return origin || "https://rentalcarsrilanka.com";
}

/**
 * Queries all users from neon_auth.user with role = 'admin'.
 */
export async function getAdminEmails(): Promise<string[]> {
    try {
        const adminUsers = await db
            .select({ email: neonAuthUsers.email })
            .from(neonAuthUsers)
            .where(eq(neonAuthUsers.role, "admin"));

        return Array.from(
            new Set(
                adminUsers
                    .map((admin) => admin.email?.trim().toLowerCase())
                    .filter(Boolean) as string[]
            )
        );
    } catch (error) {
        console.error("[admin-notifications] Failed to query admin emails:", error);
        return [];
    }
}

/**
 * Dispatches an email notification to all database administrators via Resend.
 * Safe to call without crashing the caller request if emails fail.
 */
export async function sendAdminNotification({
    subject,
    react,
}: {
    subject: string;
    react: React.ReactElement;
}): Promise<void> {
    try {
        if (!process.env.RESEND_API_KEY) {
            console.warn(
                "[admin-notifications] RESEND_API_KEY is not configured; skipping notification."
            );
            return;
        }

        const adminEmails = await getAdminEmails();

        if (adminEmails.length === 0) {
            console.warn(
                "[admin-notifications] No admin emails found in database with role = 'admin'."
            );
            return;
        }

        const resend = new Resend(process.env.RESEND_API_KEY);
        const fromEmail =
            process.env.RESEND_FROM_EMAIL ||
            "Rental Cars Sri Lanka <reservations@testmails.flexo.lol>";

        const results = await Promise.allSettled(
            adminEmails.map((email) =>
                resend.emails.send({
                    from: fromEmail,
                    to: email,
                    subject,
                    react,
                })
            )
        );

        const succeeded = results.filter((r) => r.status === "fulfilled").length;
        const failed = results.filter((r) => r.status === "rejected").length;

        if (failed > 0) {
            console.warn(
                `[admin-notifications] Sent to ${succeeded} admin(s), failed for ${failed} admin(s).`
            );
        }
    } catch (error) {
        console.error("[admin-notifications] Error dispatching admin notifications:", error);
    }
}
