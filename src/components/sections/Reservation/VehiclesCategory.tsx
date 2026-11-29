'use client';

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
        { value: "small_cars", labelKey: "small_cars", image: "https://website-files.dayarathna.me/rcsl/reservation/city_cars.png" },
        { value: "medium_cars", labelKey: "medium_cars", image: "https://website-files.dayarathna.me/rcsl/reservation/station_wagons.png" },
        { value: "suvs", labelKey: "suvs", image: "https://website-files.dayarathna.me/rcsl/reservation/suvs.png" },
        { value: "premium", labelKey: "premium", image: "https://website-files.dayarathna.me/rcsl/reservation/premium.png" },
        { value: "people_carrier", labelKey: "people_carrier", image: "https://website-files.dayarathna.me/rcsl/reservation/vans.png" },
        { value: "minivan", labelKey: "minivan", image: "https://website-files.dayarathna.me/rcsl/reservation/minivans.png" },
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

    return (
        <div className="relative min-h-[100px] flex overflow-x-auto min-w-0 pb-2 lg:pb-0 lg:grid lg:grid-cols-6 gap-[.5625rem] w-full">
            {CAR_CATEGORY_OPTIONS.map((option) => {
                const isSelected = filters.carCategory.includes(option.value);

                return (
                    <button
                        key={option.value}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => selectCategory(option.value)}
                        className={`shrink-0 min-w-[6.5rem] lg:min-w-0 flex-1 flex flex-col items-center justify-center gap-[0.75rem] py-[1rem] px-[0.625rem] rounded-[0.625rem] border cursor-pointer transition-colors ${isSelected
                            ? "border-[var(--accent)] bg-[#f4e8f3]"
                            : "border-transparent bg-white hover:border-[#D9D9D9]"
                            }`}
                    >
                        <img
                            src={option.image}
                            alt={t(`filters.car_category.${option.labelKey}`)}
                            width={96}
                            height={96}
                            className="h-[4rem] w-auto object-contain"
                        />
                        <p className="!text-[0.875rem] font-medium whitespace-nowrap lg:whitespace-normal">
                            {t(`filters.car_category.${option.labelKey}`)}
                        </p>
                    </button>
                );
            })}
        </div>
    )

}
