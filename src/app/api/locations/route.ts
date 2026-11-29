import { NextResponse } from "next/server";
import { getReservationLocations } from "@/lib/hq-api/location-fetcher";

export async function GET() {
    try {
        const locations = await getReservationLocations();

        return NextResponse.json(
            {
                success: true,
                locations,
            },
            {
                status: 200,
                headers: {
                    "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=43200",
                },
            }
        );
    } catch (error) {
        console.error("Reservation API Error whilist obtaining Locations:", error);

        return NextResponse.json(
            {
                success: false,
                error: "Request Failed",
            },
            { status: 500 }
        );
    }
}
