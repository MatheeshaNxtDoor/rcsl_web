import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Footer from "@/components/common/Footer";
import InduvidualBooking from "@/components/sections/Account/Booking/InduvidualBooking";
import Header from "@/components/common/header";

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string; booking_id: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "induvidual_booking_page" });

    return {
        title: t("title"),
        description: t("description"),
    };
}

export default async function BookingDetails({ params }: { params: Promise<{ booking_id: string }> }) {
    const { booking_id } = await params;

    const t = await getTranslations('');

    return (
        <>
            <Header variant="black" />
            <InduvidualBooking bookingId={booking_id} />
            <Footer />
        </>
    )
}