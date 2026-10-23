import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Home, Compass } from "lucide-react";
import Header from "@/components/common/header";
import Footer from "@/components/common/Footer";
import Button from "@/components/common/Button";

export default async function NotFound() {
    const locale = await getLocale();
    const t = await getTranslations("not_found_page");

    return (
        <div className="flex flex-col min-h-screen justify-between bg-[#FDFCFD]">
            <Header variant="black" />

            <main className="section relative flex-1 flex flex-col justify-center items-center">
                <div className="content-wrapper relative flex flex-col items-center justify-center text-center z-10 !py-[6rem] md:!py-[8rem] max-w-[42rem] mx-auto gap-[1.5rem]">
                    {/* Badge */}

                    {/* Big 404 Visual Number */}
                    <h1 className="text-[6rem] md:text-[8.5rem] font-extrabold text-black leading-none tracking-tight select-none">
                        4<span className="text-[#601B59]">0</span>4
                    </h1>

                    {/* Title */}
                    <h2 className="text-[1.75rem] md:text-[2.25rem] font-bold text-[#1A1A1A] tracking-tight">
                        {t("title")}
                    </h2>

                    {/* Description */}
                    <p className="text-[#6B6B6B] text-[1.0625rem] md:text-[1.1875rem] leading-[160%] max-w-[32rem]">
                        {t("description")}
                    </p>

                    {/* Action Buttons */}
                    <div className="flex flex-col sm:flex-row items-center gap-[1rem] mt-[1rem]">
                        <Link href={`/${locale}`}>
                            <Button variant="primary" className="flex items-center justify-center gap-2">
                                <span>{t("back_home")}</span>
                            </Button>
                        </Link>

                        <Link href={`/${locale}/reserve`}>
                            <Button variant="secondary" className="flex items-center justify-center gap-2">
                                <span>{t("browse_fleet")}</span>
                            </Button>
                        </Link>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
