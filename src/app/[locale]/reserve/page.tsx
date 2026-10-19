import { getTranslations } from "next-intl/server";

import ReservationFlow from "@/components/sections/Reservation/ReservationFlow";
import Footer from "@/components/common/Footer"
import Header from "@/components/common/header";

export default async function Reservation() {
    const t = await getTranslations('')

    return (
        <>
            <Header variant="black" />
            <ReservationFlow />
            <Footer />
        </>
    )
}