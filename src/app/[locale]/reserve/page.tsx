import { getTranslations } from "next-intl/server";

import ReservationFlow from "@/components/sections/Reservation/ReservationFlow";

export default async function Reservation() {
    const t = await getTranslations('')

    return (
        <ReservationFlow/>
    )
}