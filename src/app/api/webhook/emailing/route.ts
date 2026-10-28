import { after, NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";

import OtpVerification, { getOtpTranslations } from "@/components/email-templates/OtpVerification";
import React from "react";

export async function POST(request: NextRequest) {
    let body: unknown;

    try {
        body = await request.json();
    } catch (error) {
        console.error("Webhook parsing error", error);

        return NextResponse.json(
            { error: "Invalid webhook payload" },
            { status: 400 },
        );
    }

    after(async () => {
        try {
            await sendOtp(body);
        } catch (error) {
            console.error("Background processing failed", error);
        }
    });
    return NextResponse.json({ message: "Email Sent" }, { status: 200 });



}

async function sendOtp(body: any) {
    try {
        const action = body?.event_type;
        const userData = body?.user;
        const email = userData?.email;
        const eventData = body?.event_data;

        if (action !== "send.otp") {
            return NextResponse.json({ message: "Action Ignored" }, { status: 200 });
        }

        if (!email) {
            return NextResponse.json({ error: "No email found" }, { status: 400 });
        }

        const userLocale = "en";

        const translations = getOtpTranslations(userLocale);
        const subject = translations.subject.replace("{otp}", eventData?.otp_code || "");

        const recipientEmail = String(email).trim().toLowerCase();
        if (recipientEmail && process.env.RESEND_API_KEY) {
            try {
                const resend = new Resend(process.env.RESEND_API_KEY);
                const otpCode = eventData?.otp_code;

                const emailResult = await resend.emails.send({
                    from:
                        process.env.RESEND_FROM_EMAIL ||
                        "Rental Cars Sri Lanka <acc@testmails.flexo.lol>",
                    to: recipientEmail,
                    subject: "Your Verification Code is " + otpCode,
                    react: React.createElement(OtpVerification, {
                        otp: otpCode,
                        locale: userLocale,
                        expiryMinutes: 10,
                    }),
                });

                console.log("Email Sent", emailResult);
                return NextResponse.json({ message: "Email Sent" }, { status: 200 });
            } catch (error) {
                console.error("Email send error", error);
                return NextResponse.json({ error: "Failed to send email" }, { status: 500 });
            }
        }

        return NextResponse.json({ message: "No email found" }, { status: 400 });
    } catch (error) {
        console.error("Email send error", error);
        return NextResponse.json({ error: "Failed to send email" }, { status: 500 });
    }
}