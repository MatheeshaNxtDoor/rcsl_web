import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Footer from "@/components/common/Footer";
import Header from "@/components/common/header";
import AccountPage from "@/components/sections/Account/AccountPage";

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "account_page" });

    return {
        title: t("title"),
        description: t("description"),
    };
}

export default async function Account() {
    return (
        <>
            <Header variant="black" />
            <AccountPage />
            <Footer />
        </>
    );
}
