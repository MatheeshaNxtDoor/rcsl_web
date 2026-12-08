import * as React from "react";
import { NextRequest, NextResponse } from "next/server";

import { db } from "@/db/index";
import { quotationRequests } from "@/db/schema";
import AdminQuotationNotification from "@/components/email-templates/AdminQuotationNotification";
import { getBaseUrl, sendAdminNotification } from "@/lib/email/admin-notifications";

// POST — stores a "Request a quotation" submission (rental needs + company info).
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();

        const fullName = String(body.fullName ?? "").trim();
        const email = String(body.email ?? "").trim();
        const companyName = String(body.companyName ?? "").trim();
        const position = String(body.position ?? "").trim();
        const phone = String(body.phone ?? "").trim();
        const message = String(body.message ?? "").trim();

        const averageRentals = String(body.averageRentals ?? "").trim();
        const averageDuration = String(body.averageDuration ?? "").trim();
        const vehicleTypes: string[] = Array.isArray(body.vehicleTypes)
            ? body.vehicleTypes
                .map((item: unknown) => String(item).trim())
                .filter(Boolean)
            : [];
        const employees = String(body.employees ?? "").trim();
        const rentalType = String(body.rentalType ?? "").trim();

        if (
            !fullName ||
            !email ||
            !message ||
            !averageRentals ||
            !averageDuration ||
            vehicleTypes.length === 0 ||
            !employees ||
            !rentalType
        ) {
            return NextResponse.json(
                { error: "Missing required fields" },
                { status: 400 }
            );
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return NextResponse.json(
                { error: "Invalid email address" },
                { status: 400 }
            );
        }

        const [submission] = await db
            .insert(quotationRequests)
            .values({
                fullName,
                email,
                companyName: companyName || null,
                position: position || null,
                phone: phone || null,
                message,
                averageNumOfRents: averageRentals,
                averageRentDuration: averageDuration,
                // Multi-select vehicle types, stored as a comma-separated list
                whatTypeOfVehicles: vehicleTypes.join(","),
                employees,
                rentalType,
            })
            .returning();

        // Notify admins via email
        const baseUrl = getBaseUrl(request.nextUrl.origin);
        await sendAdminNotification({
            subject: `New Quotation Request from ${fullName}${companyName ? ` (${companyName})` : ""}`,
            react: React.createElement(AdminQuotationNotification, {
                fullName,
                email,
                phone: phone || null,
                companyName: companyName || null,
                position: position || null,
                employees,
                averageRentals,
                averageDuration,
                vehicleTypes: vehicleTypes.join(", "),
                message,
                adminUrl: `${baseUrl}/en/admin/quotations`,
            }),
        });

        return NextResponse.json(
            {
                success: true,
                id: submission.id,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Quotation request failed:", error);

        return NextResponse.json(
            {
                success: false,
                error: "Request Failed",
            },
            { status: 500 }
        );
    }
}
