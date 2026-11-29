import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, desc, eq, ne } from "drizzle-orm";
import { ArrowLeft, Calendar, Tag } from "lucide-react";
import Header from "@/components/common/header";
import Footer from "@/components/common/Footer";
import Button from "@/components/common/Button";
import GradientImage from "@/components/common/GradientImage";
import { db } from "@/db";
import { offers, type LocalizedText } from "@/db/schema";

export const revalidate = 3600;

interface SingleOfferPageProps {
    params: Promise<{
        locale: string;
        id: string;
    }>;
}

export async function generateMetadata({
    params,
}: SingleOfferPageProps): Promise<Metadata> {
    const { locale, id } = await params;
    const loc = locale as keyof LocalizedText;

    const [offer] = await db
        .select()
        .from(offers)
        .where(eq(offers.id, id))
        .limit(1);

    if (!offer) {
        return {
            title: "Offer Not Found | RCSL",
        };
    }

    const title = offer.offerTitle?.[loc] || offer.offerTitle?.en || "Special Offer";
    const description =
        offer.offerShortDescription?.[loc] ||
        offer.offerDescription?.[loc] ||
        offer.offerDescription?.en ||
        "";

    return {
        title: `${title} | RCSL Deals`,
        description,
        openGraph: {
            title,
            description,
            type: "website",
            images: offer.bannerImage ? [{ url: offer.bannerImage }] : [],
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: offer.bannerImage ? [offer.bannerImage] : [],
        },
    };
}

export default async function SingleOfferPage({ params }: SingleOfferPageProps) {
    const { locale, id } = await params;
    const loc = locale as keyof LocalizedText;

    const [offer] = await db
        .select()
        .from(offers)
        .where(eq(offers.id, id))
        .limit(1);

    if (!offer) {
        notFound();
    }

    // Fetch other active offers to show in "Other Offers" section at the bottom (limit 3)
    const otherOffers = await db
        .select()
        .from(offers)
        .where(ne(offers.id, offer.id))
        .orderBy(desc(offers.order), desc(offers.createdAt))
        .limit(3);

    const isEnded = offer.endDate
        ? new Date(offer.endDate).getTime() < Date.now()
        : false;

    const formatDate = (dateVal: Date | string | null | undefined) => {
        if (!dateVal) return null;
        const d = new Date(dateVal);
        if (isNaN(d.getTime())) return null;
        return d.toLocaleDateString(
            locale === "ru" ? "ru-RU" : locale === "fr" ? "fr-FR" : "en-US",
            {
                year: "numeric",
                month: "short",
                day: "numeric",
            }
        );
    };

    const formattedStartDate = formatDate(offer.startDate);
    const formattedEndDate = formatDate(offer.endDate);

    const title = offer.offerTitle?.[loc] || offer.offerTitle?.en || "";
    const description =
        offer.offerDescription?.[loc] || offer.offerDescription?.en || "";
    const shortDesc =
        offer.offerShortDescription?.[loc] ||
        offer.offerDescription?.[loc] ||
        offer.offerDescription?.en ||
        "";
    const eyebrowTag = isEnded
        ? locale === "ru"
            ? "Завершено"
            : locale === "fr"
                ? "Terminée"
                : locale === "de"
                    ? "Beendet"
                    : locale === "tr"
                        ? "Sona Erdi"
                        : locale === "zh"
                            ? "已结束"
                            : locale === "hi"
                                ? "समाप्त"
                                : locale === "ja"
                                    ? "終了"
                                    : locale === "it"
                                        ? "Terminata"
                                        : locale === "pl"
                                            ? "Zakończona"
                                            : "Ended"
        : offer.offerEyebrowTag?.[loc] ||
        offer.offerEyebrowTag?.en ||
        "Special Offer";

    const rawBannerImage = offer.bannerImage || "/images/offers/airport-offer.jpg";
    const bannerImage = rawBannerImage.startsWith("/images/")
        ? rawBannerImage.replace("/images/", "https://website-files.dayarathna.me/rcsl/")
        : rawBannerImage;
    const targetLink = offer.externalLink || "/reserve";

    const claimButtonText =
        locale === "ru"
            ? "Воспользоваться предложением"
            : locale === "fr"
                ? "Réserver cette offre"
                : locale === "de"
                    ? "Dieses Angebot sichern"
                    : locale === "tr"
                        ? "Bu Teklifi Al"
                        : locale === "zh"
                            ? "领取此优惠"
                            : locale === "hi"
                                ? "इस ऑफर का लाभ उठाएं"
                                : locale === "ja"
                                    ? "このオファーを利用する"
                                    : locale === "it"
                                        ? "Approfitta dell'Offerta"
                                        : locale === "pl"
                                            ? "Skorzystaj z tej oferty"
                                            : "Claim This Offer";

    return (
        <>
            <Header variant="black" />

            <main className="section relative">
                <div className="content-wrapper relative flex flex-col h-fit-content z-10 !pt-[7rem] md:!pt-[8.5rem] !pb-[5rem] max-w-[56rem] mx-auto">
                    {/* Back Link */}
                    <Link
                        href={`/${locale}/offers`}
                        className="inline-flex items-center gap-[0.5rem] text-[0.875rem] font-medium text-[#7A7A7A] hover:text-[#601B59] transition-colors mb-[1.75rem] w-fit group"
                    >
                        <ArrowLeft
                            size={16}
                            className="transition-transform group-hover:-translate-x-1"
                        />
                        <span>
                            {locale === "ru"
                                ? "Назад ко всем предложениям"
                                : locale === "fr"
                                    ? "Retour aux offres"
                                    : locale === "de"
                                        ? "Zurück zu allen Angeboten"
                                        : locale === "tr"
                                            ? "Tüm Tekliflere Dön"
                                            : locale === "zh"
                                                ? "返回所有优惠"
                                                : locale === "hi"
                                                    ? "सभी ऑफ़र पर वापस जाएं"
                                                    : locale === "ja"
                                                        ? "すべての特別プランに戻る"
                                                        : locale === "it"
                                                            ? "Torna a tutte le offerte"
                                                            : locale === "pl"
                                                                ? "Wróć do wszystkich ofert"
                                                                : "Back to All Offers"}
                        </span>
                    </Link>

                    {/* Metadata Header */}
                    <div className="flex flex-wrap items-center gap-[0.75rem] mb-[1rem]">
                        <span
                            className={`inline-flex items-center gap-[0.375rem] rounded-full ${isEnded ? "bg-[#4A4A4A]" : "bg-[#9A0000]"
                                } px-[0.875rem] py-[0.3125rem] text-[0.8125rem] font-bold text-white uppercase tracking-wider`}
                        >
                            <Tag size={13} />
                            {eyebrowTag}
                        </span>
                    </div>

                    {/* Title */}
                    <h1 className="text-black text-[2.25rem] md:text-[3rem] font-bold leading-[120%] tracking-tight">
                        {title}
                    </h1>

                    {/* Offer Start Date & End Date */}
                    {(formattedStartDate || formattedEndDate) && (
                        <div className="flex flex-wrap items-center gap-[0.5rem] mt-[0.875rem] text-[0.9375rem] text-[#666]">
                            <Calendar size={16} className="text-[#601B59] shrink-0" />
                            <span className="font-medium">
                                {formattedStartDate && formattedEndDate
                                    ? `${formattedStartDate} – ${formattedEndDate}`
                                    : formattedEndDate
                                        ? `${locale === "ru"
                                            ? "Действует до"
                                            : locale === "fr"
                                                ? "Valable jusqu'au"
                                                : locale === "de"
                                                    ? "Gültig bis"
                                                    : locale === "tr"
                                                        ? "Geçerlilik tarihi"
                                                        : locale === "zh"
                                                            ? "有效期至"
                                                            : locale === "hi"
                                                                ? "तक वैध"
                                                                : locale === "ja"
                                                                    ? "有効期限："
                                                                    : locale === "it"
                                                                        ? "Valida fino al"
                                                                        : locale === "pl"
                                                                            ? "Ważna do"
                                                                            : "Valid until"
                                        }: ${formattedEndDate}`
                                        : `${locale === "ru"
                                            ? "С"
                                            : locale === "fr"
                                                ? "À partir du"
                                                : locale === "de"
                                                    ? "Ab"
                                                    : locale === "tr"
                                                        ? "Başlangıç"
                                                        : locale === "zh"
                                                            ? "起止日期"
                                                            : locale === "hi"
                                                                ? "से शुरू"
                                                                : locale === "ja"
                                                                    ? "開始日："
                                                                    : locale === "it"
                                                                        ? "A partire da"
                                                                        : locale === "pl"
                                                                            ? "Od"
                                                                            : "From"
                                        }: ${formattedStartDate}`}
                            </span>
                        </div>
                    )}

                    {/* Excerpt / Lead */}
                    {shortDesc && (
                        <p className="text-[#555] text-[1.125rem] md:text-[1.25rem] leading-[160%] mt-[1.25rem] font-normal border-l-2 border-[#601B59] pl-[1rem]">
                            {shortDesc}
                        </p>
                    )}

                    {/* Banner Image */}
                    <div className="relative w-full aspect-[16/9] overflow-hidden rounded-[1rem] bg-[#EDEDED] my-[2.5rem]">
                        <img
                            src={bannerImage}
                            alt={title}
                            className="w-full h-full object-cover"
                        />
                    </div>

                    {/* Full Description & Highlights */}
                    <article
                        className="blog-content w-full"
                        dangerouslySetInnerHTML={{ __html: description }}
                    />

                    {/* Claim Offer CTA Box */}
                    <div className="mt-[1.5rem] flex flex-col md:flex-row items-center justify-between gap-[1.5rem] rounded-[1rem] border border-[#D9D9D9] p-[2rem]">
                        <div>
                            <h3 className="text-[1.375rem] font-bold text-black mb-[0.375rem]">
                                {locale === "ru"
                                    ? "Готовы отправиться в путь?"
                                    : locale === "fr"
                                        ? "Prêt à prendre la route ?"
                                        : locale === "de"
                                            ? "Bereit für dieses Sonderangebot?"
                                            : locale === "tr"
                                                ? "Bu Özel Fiyatı Kaçırmayın!"
                                                : locale === "zh"
                                                    ? "准备好享受此专属特惠了吗？"
                                                    : locale === "hi"
                                                        ? "क्या आप इस विशेष दर को लॉक करने के लिए तैयार हैं?"
                                                        : locale === "ja"
                                                            ? "この特別プランで予約しませんか？"
                                                            : locale === "it"
                                                                ? "Pronto a bloccare questa tariffa speciale?"
                                                                : locale === "pl"
                                                                    ? "Gotowy, aby skorzystać z tej wyjątkowej stawki?"
                                                                    : "Ready to Lock In This Special Rate?"}
                            </h3>
                            <p className="text-[#6B6B6B] text-[0.9375rem]">
                                {locale === "ru"
                                    ? "Забронируйте сейчас, чтобы гарантировать лучшую цену и наличие автомобиля."
                                    : locale === "fr"
                                        ? "Réservez dès maintenant pour profiter de cette offre et garantir la disponibilité."
                                        : locale === "de"
                                            ? "Buchen Sie Ihr Fahrzeug noch heute und genießen Sie zuverlässige Autovermietung in Sri Lanka."
                                            : locale === "tr"
                                                ? "Aracınızı bugün ayırtın ve Sri Lanka'da güvenilir araç kiralama deneyiminin tadını çıkarın."
                                                : locale === "zh"
                                                    ? "立即预订车辆，在斯里兰卡享受安全可靠的自驾租车服务。"
                                                    : locale === "hi"
                                                        ? "आज ही अपना वाहन बुक करें और श्रीलंका में सत्यापित और भरोसेमंद कार किराये का आनंद लें।"
                                                        : locale === "ja"
                                                            ? "今すぐレンタカーを予約して、スリランカで安心・快適なドライブをお楽しみください。"
                                                            : locale === "it"
                                                                ? "Prenota oggi il tuo veicolo e goditi un noleggio auto sicuro e affidabile in Sri Lanka."
                                                                : locale === "pl"
                                                                    ? "Zarezerwuj swój pojazd już dziś i ciesz się sprawdzonym, bezpiecznym wynajmem aut na Sri Lance."
                                                                    : "Book your vehicle today and enjoy verified, dependable car rentals in Sri Lanka."}
                            </p>
                        </div>
                        <Link href={targetLink}>
                            <Button variant="primary">
                                {claimButtonText}
                            </Button>
                        </Link>
                    </div>

                    {/* Other Offers Section */}
                    {otherOffers.length > 0 && (
                        <div className="mt-[4.5rem] pt-[3rem] border-t border-[#E6E1E8] flex flex-col gap-[2rem] w-full">
                            <div className="flex flex-row justify-between items-center w-full">
                                <h2 className="text-[1.75rem] font-bold text-black tracking-tight">
                                    {locale === "ru"
                                        ? "Другие специальные предложения"
                                        : locale === "fr"
                                            ? "Autres offres promotionnelles"
                                            : locale === "de"
                                                ? "Weitere Sonderangebote"
                                                : locale === "tr"
                                                    ? "Diğer Özel Teklifler"
                                                    : locale === "zh"
                                                        ? "其他精选特惠"
                                                        : locale === "hi"
                                                            ? "अन्य विशेष ऑफ़र"
                                                            : locale === "ja"
                                                                ? "その他の特別プラン"
                                                                : locale === "it"
                                                                    ? "Altre offerte speciali"
                                                                    : locale === "pl"
                                                                        ? "Inne oferty specjalne"
                                                                        : "Other Special Offers"}
                                </h2>
                                <Link
                                    href={`/${locale}/offers`}
                                    className="text-[0.9375rem] font-medium text-[#601B59] hover:underline"
                                >
                                    {locale === "ru"
                                        ? "Все предложения →"
                                        : locale === "fr"
                                            ? "Toutes les offres →"
                                            : locale === "de"
                                                ? "Alle Angebote anzeigen →"
                                                : locale === "tr"
                                                    ? "Tüm teklifleri gör →"
                                                    : locale === "zh"
                                                        ? "查看全部优惠 →"
                                                        : locale === "hi"
                                                            ? "सभी ऑफ़र देखें →"
                                                            : locale === "ja"
                                                                ? "すべてのオファーを見る →"
                                                                : locale === "it"
                                                                    ? "Tutte le offerte →"
                                                                    : locale === "pl"
                                                                        ? "Zobacz wszystkie oferty →"
                                                                        : "View all offers →"}
                                </Link>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-[1.5625rem] w-full aspect-[1340/400]">
                                {otherOffers.map((item) => {
                                    const otherIsEnded = item.endDate
                                        ? new Date(item.endDate).getTime() < Date.now()
                                        : false;
                                    const otherTitle =
                                        item.offerTitle?.[loc] || item.offerTitle?.en || "";
                                    const otherDesc =
                                        item.offerDescription?.[loc] ||
                                        item.offerDescription?.en ||
                                        "";
                                    const otherTag = otherIsEnded
                                        ? locale === "ru"
                                            ? "Завершено"
                                            : locale === "fr"
                                                ? "Terminée"
                                                : "Ended"
                                        : item.offerEyebrowTag?.[loc] ||
                                        item.offerEyebrowTag?.en ||
                                        "Deal";

                                    return (
                                        <GradientImage
                                            key={item.id}
                                            src={item.bannerImage || "/images/offers/airport-offer.jpg"}
                                            alt={otherTitle}
                                            direction="top"
                                            className="h-[18rem] p-[1.25rem] rounded-[0.625rem] relative group overflow-hidden"
                                        >
                                            <div className="relative flex flex-col gap-[0.5rem] justify-top items-left z-10 rounded-[0.625rem]">
                                                <div
                                                    className={`relative flex flex-col justify-center w-fit h-fit items-center ${otherIsEnded ? "bg-[#4A4A4A]" : "bg-[#9A0000]"
                                                        } px-[0.5rem] py-[0.25rem] rounded-[0.3125rem]`}
                                                >
                                                    <p className="text-white text-xs font-medium">
                                                        {otherTag}
                                                    </p>
                                                </div>
                                                <h4 className="text-white text-base font-bold leading-tight line-clamp-2">
                                                    {otherTitle}
                                                </h4>
                                                <p className="text-white text-xs leading-relaxed opacity-90 line-clamp-3">
                                                    {otherDesc}
                                                </p>
                                            </div>

                                            <Link
                                                href={`/${locale}/offers/${item.id}`}
                                                className="absolute inset-0 z-20 cursor-pointer"
                                                aria-label={otherTitle}
                                            />
                                        </GradientImage>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            </main>

            <Footer />
        </>
    );
}
