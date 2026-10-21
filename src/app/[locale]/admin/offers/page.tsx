import type { Metadata } from "next";
import { asc, desc } from "drizzle-orm";
import { db } from "@/db";
import { offers } from "@/db/schema";
import OffersManager, { OfferItem } from "@/components/sections/Admin/OffersManager";

export const metadata: Metadata = {
    title: "Offers Management",
};

export default async function AdminOffersPage() {
    const rawOffers = await db
        .select()
        .from(offers)
        .orderBy(asc(offers.order));

    const initialOffers: OfferItem[] = rawOffers.map((item) => ({
        id: item.id,
        offerTitle: item.offerTitle,
        offerDescription: item.offerDescription,
        offerEyebrowTag: item.offerEyebrowTag,
        offerValue: item.offerValue,
        bannerImage: item.bannerImage,
        externalLink: item.externalLink,
        featured: item.featured,
        order: item.order,
        startDate: item.startDate,
        endDate: item.endDate,
        createdAt: item.createdAt,
    }));

    return (
        <div className="flex flex-col gap-[1.875rem]">
            <div>
                <h1 className="text-[1.75rem] font-semibold text-[#1A1A1A]">
                    Offers Management
                </h1>
                <p className="text-[0.9375rem] text-[#7A7A7A]">
                    Publish, edit, and localize promotional discounts and vehicle rental packages across all supported languages.
                </p>
            </div>

            <OffersManager initialOffers={initialOffers} />
        </div>
    );
}
