'use client';

import Image from "next/image";
import { useTranslations } from "next-intl";
import type { CarCategory, Filters } from "./types";


type FilterArrayKey = "carCategory";


type VehiclesCategoryProps = {
    filters: Filters;

    onToggleFilter: (
        key: FilterArrayKey,
        value: string
    ) => void;

    onUpdateFilter: <K extends keyof Filters>(
        key: K,
        value: Filters[K]
    ) => void;

    onReset: () => void;
};


const CAR_CATEGORY_OPTIONS: {
    value: CarCategory;
    labelKey: string;
    image: string;
}[] = [
    { value: "city_cars", labelKey: "city_cars", image: "/images/reservation/city_cars.png" },
    { value: "station_wagon", labelKey: "station_wagon", image: "/images/reservation/station_wagons.png" },
    { value: "suv", labelKey: "suvs", image: "/images/reservation/suvs.png" },
    { value: "premium", labelKey: "premium", image: "/images/reservation/premium.png" },
    { value: "vans", labelKey: "vans", image: "/images/reservation/vans.png" },
    { value: "minivans", labelKey: "minivans", image: "/images/reservation/minivans.png" },
];


export default function VehiclesCategory({
    filters,
    onUpdateFilter
}: VehiclesCategoryProps) {
    const t = useTranslations('reservation_page');

    function selectCategory(category: CarCategory) {
        onUpdateFilter(
            "carCategory",
            filters.carCategory.includes(category) ? [] : [category]
        );
    }

    return(
            <div className="relative max-w-[59.6875rem] min-h-[100px] grid grid-cols-6 gap-[0.625rem]">
                {CAR_CATEGORY_OPTIONS.map((option) => {
                    const isSelected = filters.carCategory.includes(option.value);

                    return (
                        <button
                            key={option.value}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => selectCategory(option.value)}
                            className={`flex flex-col items-center justify-center gap-[0.75rem] py-[1rem] px-[0.625rem] rounded-[0.625rem] border cursor-pointer transition-colors ${
                                isSelected
                                    ? "border-[var(--accent)] bg-[#f4e8f3]"
                                    : "border-transparent bg-white hover:border-[#D9D9D9]"
                            }`}
                        >
                            <Image
                                src={option.image}
                                alt={t(`filters.car_category.${option.labelKey}`)}
                                width={96}
                                height={96}
                                className="h-[4rem] w-auto object-contain"
                            />
                            <p className="!text-[0.875rem] font-medium">
                                {t(`filters.car_category.${option.labelKey}`)}
                            </p>
                        </button>
                    );
                })}
            </div>
    )

}
