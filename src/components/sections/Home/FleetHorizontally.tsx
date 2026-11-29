"use client";

import { useRef, useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function FleetHorizontally() {
    const t = useTranslations("home_page");
    const sliderRef = useRef<HTMLDivElement>(null);
    const headingsRef = useRef<HTMLDivElement>(null);
    const [paddingLeft, setPaddingLeft] = useState<number>(0);

    const [isPaused, setIsPaused] = useState(false);

    useEffect(() => {
        const updatePadding = () => {
            if (headingsRef.current) {
                const rect = headingsRef.current.getBoundingClientRect();
                setPaddingLeft(rect.left);
            }
        };

        updatePadding();
        window.addEventListener("resize", updatePadding);
        return () => window.removeEventListener("resize", updatePadding);
    }, []);

    useEffect(() => {
        if (isPaused) return;

        const interval = setInterval(() => {
            if (!sliderRef.current) return;
            const slider = sliderRef.current;
            const card = slider.querySelector<HTMLElement>(":scope > div > div");
            const scrollAmount = card ? card.offsetWidth + 24 : 400;

            const isAtEnd =
                slider.scrollLeft + slider.clientWidth >= slider.scrollWidth - 30;

            if (isAtEnd) {
                slider.scrollTo({ left: 0, behavior: "smooth" });
            } else {
                slider.scrollBy({ left: scrollAmount, behavior: "smooth" });
            }
        }, 2000);

        return () => clearInterval(interval);
    }, [isPaused]);

    const scroll = (direction: "left" | "right") => {
        if (!sliderRef.current) return;
        const card = sliderRef.current.querySelector<HTMLElement>(":scope > div > div");
        const scrollAmount = card ? card.offsetWidth + 24 : 400;
        sliderRef.current.scrollBy({
            left: direction === "left" ? -scrollAmount : scrollAmount,
            behavior: "smooth",
        });
    };

    const fleetItems = [
        {
            id: "city_car",
            image: "https://website-files.dayarathna.me/rcsl/fleet/city_car.png",
            alt: "City Car",
            title: t("fleet_section.city_car.title"),
            description: t("fleet_section.city_car.description"),
        },
        {
            id: "station_wagon",
            image: "https://website-files.dayarathna.me/rcsl/fleet/station_wagon.png",
            alt: "Station Wagon",
            title: t("fleet_section.station_wagon.title"),
            description: t("fleet_section.station_wagon.description"),
        },
        {
            id: "suv",
            image: "https://website-files.dayarathna.me/rcsl/fleet/suv.png",
            alt: "SUV",
            title: t("fleet_section.suv.title"),
            description: t("fleet_section.suv.description"),
        },
        {
            id: "premium",
            image: "https://website-files.dayarathna.me/rcsl/fleet/premium.png",
            alt: "Premium Car",
            title: t("fleet_section.premium.title"),
            description: t("fleet_section.premium.description"),
        },
        {
            id: "vans",
            image: "https://website-files.dayarathna.me/rcsl/fleet/vans.png",
            alt: "Vans",
            title: t("fleet_section.vans.title"),
            description: t("fleet_section.vans.description"),
        },
        {
            id: "mini_vans",
            image: "https://website-files.dayarathna.me/rcsl/fleet/minivan.png",
            alt: "Mini Vans",
            title: t("fleet_section.mini_vans.title"),
            description: t("fleet_section.mini_vans.description"),
        },
    ];

    const paddingValue =
        paddingLeft > 0
            ? `${paddingLeft}px`
            : "max(1rem, calc((100vw - 90rem) / 2))";

    return (
        <div className="section relative overflow-hidden w-full">
            <div className="content-wrapper relative z-10 flex h-fit flex-col gap-6 px-4 sm:px-6 lg:px-0 !pb-6">
                <div ref={headingsRef} className="headings-wrapper">
                    <h2 className="text-black max-w-[28.125rem]"> {t("fleet_section.title")} </h2>
                    <p className="text-black max-w-[27.5rem]"> {t("fleet_section.description")} </p>
                </div>

                <div className="flex items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={() => scroll("left")}
                        aria-label="Previous slide"
                        className="flex h-11 w-11 items-center justify-center rounded-full border border-[#D9D9D9] bg-white text-black shadow-sm transition-all hover:border-[#601B59] hover:bg-[#601B59] hover:text-white active:scale-95 cursor-pointer"
                    >
                        <ChevronLeft size={22} />
                    </button>
                    <button
                        type="button"
                        onClick={() => scroll("right")}
                        aria-label="Next slide"
                        className="flex h-11 w-11 items-center justify-center rounded-full border border-[#D9D9D9] bg-white text-black shadow-sm transition-all hover:border-[#601B59] hover:bg-[#601B59] hover:text-white active:scale-95 cursor-pointer"
                    >
                        <ChevronRight size={22} />
                    </button>
                </div>
            </div>

            <div
                ref={sliderRef}
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
                onTouchStart={() => setIsPaused(true)}
                onTouchEnd={() => setIsPaused(false)}
                className="w-full overflow-x-auto scroll-smooth snap-x snap-mandatory pb-16 pt-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                style={{
                    scrollPaddingLeft: paddingValue,
                    scrollPaddingRight: paddingValue,
                }}
            >
                <div
                    className="flex w-max gap-5 sm:gap-6"
                    style={{
                        paddingLeft: paddingValue,
                        paddingRight: paddingValue,
                    }}
                >
                    {fleetItems.map((item) => (
                        <div
                            key={item.id}
                            className="flex w-[18rem] sm:w-[22rem] lg:w-[24rem] shrink-0 snap-start flex-col items-center lg:items-start justify-start gap-[1.5625rem] p-5 sm:p-6 rounded-[0.625rem] bg-white transition-all"
                        >
                            <div className="flex h-[180px] sm:h-[220px] w-full items-center justify-center">
                                <img
                                    src={item.image}
                                    alt={item.alt}
                                    width={380}
                                    height={304}
                                    className="h-auto max-h-full w-full max-w-[23.75rem] object-contain"
                                />
                            </div>
                            <div className="flex max-w-[15.625rem] flex-col gap-[0.625rem] text-center lg:text-left">
                                <h3 className="text-black">{item.title}</h3>
                                <p className="text-black !text-[1.20rem]">{item.description}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
