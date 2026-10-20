import Header from "@/components/common/header";
import Hero from "@/components/sections/Business/Hero";
import Footer from "@/components/common/Footer"
import Fleet from "@/components/sections/Home/Fleet";
import CTA from "@/components/common/CTA";
import Features from "@/components/sections/Business/Features";
import { getTranslations } from "next-intl/server";

export default async function Business() {
    const t = await getTranslations('')

    return (
        <>
            <Header />
            <Hero />
            <Features />
            <Fleet />
            <CTA />
            <Footer />
        </>
    )
}