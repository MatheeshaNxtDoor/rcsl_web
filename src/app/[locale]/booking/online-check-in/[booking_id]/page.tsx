import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { auth } from "@/lib/auth/server";
import { db } from "@/db/index";
import { onlineCheckIns } from "@/db/schema";
import OnlineCheckIn from "@/components/sections/Account/Booking/OnlineCheckIn";
import Footer from "@/components/common/Footer";
import Header from "@/components/common/header";

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string; booking_id: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "online_check_in_page" });

    return {
        title: t("title"),
        description: t("description"),
    };
}

const UUID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function OnlineCheckInPage({ params }: { params: Promise<{ booking_id: string }> }) {
    const { booking_id } = await params;

    // An approved check-in has nothing left to do here — send the user
    // back to the account page (or home when signed out).
    if (UUID_RE.test(booking_id)) {
        const [checkIn] = await db
            .select({ status: onlineCheckIns.status })
            .from(onlineCheckIns)
            .where(eq(onlineCheckIns.bookingId, booking_id))
            .limit(1);

        if (checkIn?.status === "approved") {
            const { data: session } = await auth.getSession();

            redirect(session?.user ? "/account" : "/");
        }
    }

    const t = await getTranslations('')

    return (
        <>
            <Header variant="black" />
            <OnlineCheckIn bookingId={booking_id} />
            <Footer />

        </>
    )

}
