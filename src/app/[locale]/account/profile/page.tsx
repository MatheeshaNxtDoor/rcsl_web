import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Footer from "@/components/common/Footer";
import Header from "@/components/common/header";
import ProfilePage from "@/components/sections/Account/Profile/ProfilePage";

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "account_page" });

    return {
        title: t("profile_card.title"),
        description: t("profile_card.description"),
    };
}

export default async function AccountProfile() {
    return (
        <>
            <Header variant="black" />
            <ProfilePage />
            <Footer />
        </>
    );
}