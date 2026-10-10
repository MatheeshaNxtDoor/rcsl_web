import { NextRequest, NextResponse } from "next/server";
import { lookupHqCustomerByEmail } from "@/lib/hq-api/customers";

// POST — checks whether a customer already exists on HQ by email.
// Returns { exists: true, hqCustomerId } or { exists: false }.
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const email = String(body.email ?? "").trim();

        if (!email) {
            return NextResponse.json(
                { error: "Email is required" },
                { status: 400 }
            );
        }

        const result = await lookupHqCustomerByEmail(email);

        return NextResponse.json(result, { status: 200 });
    } catch (error) {
        console.error("HQ customer lookup failed:", error);

        return NextResponse.json(
            {
                success: false,
                error: "Request Failed",
            },
            { status: 500 }
        );
    }
}
