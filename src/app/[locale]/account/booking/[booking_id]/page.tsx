import { getTranslations } from "next-intl/server";
import Footer from "@/components/common/Footer";
import InduvidualBooking from "@/components/sections/Account/Booking/InduvidualBooking";


export default async function BookingDetails({ params }: { params: Promise<{ booking_id: string }> }) {
    const { booking_id } = await params;

    const t = await getTranslations('')

    return (
        <>  
            <InduvidualBooking bookingId={booking_id}/>
            <Footer/>
        </>
    )
}