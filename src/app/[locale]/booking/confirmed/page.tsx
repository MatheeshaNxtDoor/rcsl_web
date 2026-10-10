import { Suspense } from "react";

import ConfirmedPage from "@/components/sections/Booking/ConfirmedPage";
import Footer from "@/components/common/Footer";

export default function BookingConfirmed() {
    return (
        <>
            <Suspense>
                <ConfirmedPage />
            </Suspense>
            <Footer />
        </>
    );
}
