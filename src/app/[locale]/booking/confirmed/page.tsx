import { Suspense } from "react";

import ConfirmedPage from "@/components/sections/Booking/ConfirmedPage";
import Footer from "@/components/common/Footer";
import Header from "@/components/common/header";

export default function BookingConfirmed() {
    return (
        <>
            <Header variant="black" />
            <Suspense>
                <ConfirmedPage />
            </Suspense>
            <Footer />
        </>
    );
}
