import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";

import { auth } from "@/lib/auth/server";
import { db } from "@/db/index";
import {
    bookings,
    customerProfiles,
    savedCarts,
} from "@/db/schema";
import { isModificationBlocked } from "@/lib/booking/cutoff";
import ReservationUpdateFlow from "@/components/sections/ReservationUpdate/ReservationUpdateFlow";
import Footer from "@/components/common/Footer";
import Header from "@/components/common/header";

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string; booking_id: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "reservation_update" });

    return {
        title: t("title"),
        description: t("description"),
    };
}

const UUID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ModifyBookingPage({ params }: { params: Promise<{ booking_id: string }> }) {
    const { booking_id } = await params;

    // Modifications close 48 hours before pickup — send the user back
    // to the booking page when the window has passed.
    if (UUID_RE.test(booking_id)) {
        const { data: session } = await auth.getSession();

        if (session?.user) {
            const [profile] = await db
                .select({ id: customerProfiles.id })
                .from(customerProfiles)
                .where(eq(customerProfiles.authUserId, session.user.id))
                .limit(1);

            if (profile) {
                const [row] = await db
                    .select({
                        pickUpDate: savedCarts.pickUpDate,
                        pickUpTime: savedCarts.pickUpTime,
                    })
                    .from(bookings)
                    .innerJoin(savedCarts, eq(bookings.cartId, savedCarts.id))
                    .where(
                        and(
                            eq(bookings.id, booking_id),
                            eq(savedCarts.customerId, profile.id)
                        )
                    )
                    .limit(1);

                if (
                    row &&
                    isModificationBlocked(row.pickUpDate, row.pickUpTime)
                ) {
                    redirect(`/account/booking/${booking_id}`);
                }
            }
        }
    }

    return (
        <>
            <Header variant="black" />
            <ReservationUpdateFlow bookingId={booking_id} />
            <Footer />
        </>
    )
}
