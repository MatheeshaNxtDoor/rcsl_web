import { getTranslations } from "next-intl/server";

import OnlineCheckIn from "@/components/sections/Account/Booking/OnlineCheckIn";
import Footer from "@/components/common/Footer";


export default async function OnlineCheckInPage({ params }: { params: Promise<{ booking_id: string }> }) {
    const { booking_id } = await params;

    const t = await getTranslations('')

    return (
        <>
            <OnlineCheckIn bookingId={booking_id} />
            <Footer />

        </>
    )

}