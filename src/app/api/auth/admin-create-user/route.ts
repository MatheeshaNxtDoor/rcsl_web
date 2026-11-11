import { db } from "@/db/index";
import { claimAccount } from "@/db/schema";
import { after, NextRequest, NextResponse } from "next/server";
import Welcome, { getWelcomeTranslations } from "@/components/email-templates/Welcome";
import { Resend } from "resend";
import React from "react";

async function sendNotification(name: string, email: string, userLocale: string) {


    try {
        const resend = new Resend(process.env.RESEND_API_KEY);

        const emailResult = await resend.emails.send({
            from:
                process.env.RESEND_FROM_EMAIL ||
                `Accounts - Rentalcars Sri Lanka <accounts@${process.env.RESEND_FROM_EMAIL}>`,
            to: email,
            subject: "An admin created an account for you",
            react: React.createElement(Welcome, {
                recipientName: name,
                locale: userLocale,
                loginUrl: `${process.env.PUBLIC_DOMAIN}/auth`,
            }),
        });

        console.log("Email Sent", emailResult);
    } catch (error) {
        console.error("Email send error", error);
        // return NextResponse.json({ error: "Failed to send email" }, { status: 500 });
    }
}


export async function POST(request: NextRequest) {
    try {
        const body = await request.json();

        const email = String(body.email ?? "").trim();

        // Accept an explicit `name`, or build it from firstName and lastName.
        const name = String(
            body.name ??
            [body.firstName, body.lastName]
                .filter(Boolean)
                .join(" ")
        ).trim();

        if (!email) {
            return NextResponse.json(
                { error: "Email is required" },
                { status: 400 }
            );
        }

        if (!name) {
            return NextResponse.json(
                { error: "Name is required" },
                { status: 400 }
            );
        }

        const projectId = process.env.NEON_PROJECT_ID;
        const branchId = process.env.NEON_BRANCH_ID;
        const apiToken = process.env.API_TOKEN;

        if (!projectId || !branchId || !apiToken) {
            return NextResponse.json(
                { error: "Missing Neon environment variables" },
                { status: 500 }
            );
        }

        const neonUrl =
            `https://console.neon.tech/api/v2/projects/${projectId}` +
            `/branches/${branchId}/auth/users`;

        const neonRes = await fetch(neonUrl, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiToken}`,
                "Content-Type": "application/json",
                Accept: "application/json",
            },
            body: JSON.stringify({
                email,
                name,
            }),
        });

        const neonData = await neonRes.json().catch(() => null);

        // A Response object is always truthy, so check `ok` or `status`.
        if (!neonRes.ok) {
            return NextResponse.json(
                {
                    error: "Failed to create user",
                    details: neonData,
                },
                { status: neonRes.status }
            );
        }

        // claimAccount record
        // Generate a random Token
        const token = crypto.randomUUID();

        const insertClaimAccount = await db
            .insert(claimAccount)
            .values({
                neonAuthUserId: neonData?.id,
                email: email,
                resetToken: token,
            })
            .returning()

        const claimAccountRecord = insertClaimAccount[0];

        if (!claimAccountRecord) {
            return NextResponse.json(
                { error: "Failed to create claim account record" },
                { status: 500 }
            );
        }

        const recipientEmail = String(email).trim().toLowerCase();
        if (recipientEmail && process.env.RESEND_API_KEY) {
            after(async () => {
                try {
                    await sendNotification(name, recipientEmail, "en");
                } catch (error) {
                    console.error("Email send error", error);
                }
            })
        }


        return NextResponse.json(
            {
                success: true,
                user: neonData,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Create Neon user error:", error);

        return NextResponse.json(
            { error: "Invalid request or server error" },
            { status: 500 }
        );
    }
}
