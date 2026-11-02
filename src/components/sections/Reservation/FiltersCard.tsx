'use client';

import type { CSSProperties } from "react";
import type { Filters } from "./types";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl"
import { Cog, Fuel, Car, Luggage, BadgeDollarSign, Route, Gauge, Users } from "lucide-react";

type FilterArrayKey =
    | "transmission"
    | "fuelType"
    | "carCategory";

const PRICE_MIN = 15;
const PRICE_MAX = 150;
const PRICE_STEP = 5;

const LUGGAGE_OPTIONS = [2, 4, 5, 7];
const SEATS_OPTIONS = [2, 4, 5, 7];

const DISTANCE_LIMITS = {
    per_day: { min: 50, max: 500, step: 50 },
    per_week: { min: 350, max: 3500, step: 350 },
    per_month: { min: 1500, max: 15000, step: 1500 },
} as const;

type DistancePeriod = keyof typeof DISTANCE_LIMITS;

type FiltersCardProps = {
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

type DualRangeSliderProps = {
    min: number;
    max: number;
    step: number;
    minValue: number;
    maxValue: number;
    onMinChange: (value: number) => void;
    onMaxChange: (value: number) => void;
    formatMinLabel: (value: number) => string;
    formatMaxLabel: (value: number) => string;
};

function DualRangeSlider({
    min,
    max,
    step,
    minValue,
    maxValue,
    onMinChange,
    onMaxChange,
    formatMinLabel,
    formatMaxLabel,
}: DualRangeSliderProps) {
    const minRatio = (minValue - min) / (max - min);
    const maxRatio = (maxValue - min) / (max - min);

    return (
        <div className="relative w-full flex flex-col gap-[0.625rem]">
            <div className="relative w-full h-[1.375rem]">
                <div className="absolute top-1/2 -translate-y-1/2 w-full h-[0.375rem] rounded-full bg-[#e8e8e8]" />
                <div
                    className="absolute top-1/2 -translate-y-1/2 h-[0.375rem] rounded-full bg-[var(--accent)]"
                    style={{
                        left: `calc(11px + (100% - 22px) * ${minRatio})`,
                        width: `calc((100% - 22px) * ${maxRatio - minRatio})`,
                    }}
                />
                <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={maxValue}
                    onChange={(event) =>
                        onMaxChange(
                            Math.max(
                                Number(event.target.value),
                                minValue + step
                            )
                        )
                    }
                    className="dual-range-input"
                />
                <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={minValue}
                    onChange={(event) =>
                        onMinChange(
                            Math.min(
                                Number(event.target.value),
                                maxValue - step
                            )
                        )
                    }
                    className="dual-range-input"
                />
            </div>

            <div className="relative w-full flex flex-row justify-between">
                <p className="!text-[0.875rem] font-medium text-[#6B6B6B]">{formatMinLabel(minValue)}</p>
                <p className="!text-[0.875rem] font-medium text-[#6B6B6B]">{formatMaxLabel(maxValue)}</p>
            </div>
        </div>
    );
}



export default function FiltersCard({
    filters,
    onToggleFilter,
    onUpdateFilter,
    onReset,
}: FiltersCardProps) {

    const t = useTranslations('reservation_page.filters')

    const minPrice = filters.minPricePerDay ?? PRICE_MIN;
    const maxPrice = filters.maxPricePerDay ?? PRICE_MAX;

    const distancePeriod: DistancePeriod | null =
        filters.distanceLimit === "per_day" ||
            filters.distanceLimit === "per_week" ||
            filters.distanceLimit === "per_month"
            ? filters.distanceLimit
            : null;

    const distanceScale = distancePeriod
        ? DISTANCE_LIMITS[distancePeriod]
        : null;

    function selectDistancePeriod(period: DistancePeriod) {
        onUpdateFilter(
            "distanceLimit",
            filters.distanceLimit === period ? "all" : period
        );
        onUpdateFilter("minDistanceLimit", null);
        onUpdateFilter("maxDistanceLimit", null);
    }

    const router = useRouter();
    const searchParams = useSearchParams();
    const pathname = usePathname();

    const isLimited = searchParams.get('limited_mileage') === 'true';

    function handleMileageChange(limited: boolean) {
        const params = new URLSearchParams(searchParams.toString());
        params.set('limited_mileage', String(limited));
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }

    const luggageIndex =
        filters.luggage === null
            ? 0
            : Math.max(0, LUGGAGE_OPTIONS.indexOf(filters.luggage));

    const seatsIndex =
        filters.minSeats === null
            ? 0
            : Math.max(0, SEATS_OPTIONS.indexOf(filters.minSeats));

    return (
        <div className="relative w-full max-w-full lg:max-w-[20.5rem] min-h-[100px] flex flex-col gap-[0.625rem] p-[0.9375rem] rounded-[0.625rem] border border-[#D9D9D9] bg-white">
            <div className="relative w-full flex flex-row justify-between items-center gap-[0.625rem] pb-[0.625rem] border-b border-b-[#D9D9D9]">
                <h5>Filters</h5>
                <p className="cursor-pointer" onClick={onReset}>{t('clear_all')}</p>
            </div>

            <div className="relative w-full flex flex-col gap-[0.625rem] items-left justify-start py-[1.25rem] border-b border-b-[#D9D9D9]">
                <div className="relative w-full flex flex-row gap-[0.625rem] items-center pb-[0.625rem]">
                    <Gauge size={18} className="shrink-0 text-[var(--accent)]" />
                    <p className="!text-[1.125rem] !font-medium">{t('mileage.title')}</p>
                </div>

                <label className="flex flex-row gap-[0.625rem] relative items-center cursor-pointer">
                    <input
                        type="checkbox"
                        checked={isLimited}
                        onChange={() => handleMileageChange(!isLimited)}
                    />
                    {t('mileage.limited')}
                </label>

                <label className="flex flex-row gap-[0.625rem] relative items-center cursor-pointer">
                    <input
                        type="checkbox"
                        checked={!isLimited}
                        onChange={() => handleMileageChange(!isLimited)}
                    />
                    {t('mileage.unlimited')}
                </label>
            </div>

            <div className="relative w-full flex flex-col gap-[0.625rem] items-left justify-start py-[1.25rem] border-b border-b-[#D9D9D9]">
                <div className="relative w-full flex flex-row gap-[0.625rem] items-center pb-[0.625rem]">
                    <Cog size={18} className="shrink-0 text-[var(--accent)]" />
                    <p className="!text-[1.125rem] !font-medium">{t('transmission.title')}</p>
                </div>

                <label className="flex flex-row gap-[0.625rem] relative items-center">
                    <input
                        type="checkbox"
                        checked={filters.transmission.includes(
                            "automatic"
                        )}
                        onChange={() =>
                            onToggleFilter(
                                "transmission",
                                "automatic"
                            )
                        }></input>
                    {t('transmission.automatic')}
                </label>

                <label className="flex flex-row gap-[0.625rem] relative items-center">
                    <input
                        type="checkbox"
                        checked={filters.transmission.includes(
                            "manual"
                        )}
                        onChange={() =>
                            onToggleFilter(
                                "transmission",
                                "manual"
                            )
                        }></input>
                    {t('transmission.manual')}
                </label>


            </div>



            <div className="relative w-full flex flex-col gap-[0.625rem] items-left justify-start py-[1.25rem] border-b border-b-[#D9D9D9]">
                <div className="relative w-full flex flex-row gap-[0.625rem] items-center pb-[0.625rem]">
                    <Fuel size={18} className="shrink-0 text-[var(--accent)]" />
                    <p className="!text-[1.125rem] !font-medium">{t('fuel_type.title')}</p>
                </div>

                <div className="relative grid grid-cols-2 grid-rows-2 gap-[0.625rem]">
                    <label className="flex flex-row gap-[0.625rem] relative items-center">
                        <input
                            type="checkbox"
                            checked={filters.fuelType.includes(
                                "petrol"
                            )}
                            onChange={() =>
                                onToggleFilter(
                                    "fuelType",
                                    "petrol"
                                )
                            }></input>
                        {t('fuel_type.petrol')}
                    </label>

                    <label className="flex flex-row gap-[0.625rem] relative items-center">
                        <input
                            type="checkbox"
                            checked={filters.fuelType.includes(
                                "diesel"
                            )}
                            onChange={() =>
                                onToggleFilter(
                                    "fuelType",
                                    "diesel"
                                )
                            }></input>
                        {t('fuel_type.diesel')}
                    </label>

                    <label className="flex flex-row gap-[0.625rem] relative items-center">
                        <input
                            type="checkbox"
                            checked={filters.fuelType.includes(
                                "electric"
                            )}
                            onChange={() =>
                                onToggleFilter(
                                    "fuelType",
                                    "electric"
                                )
                            }></input>
                        {t('fuel_type.electric')}
                    </label>

                    <label className="flex flex-row gap-[0.625rem] relative items-center">
                        <input
                            type="checkbox"
                            checked={filters.fuelType.includes(
                                "hybrid"
                            )}
                            onChange={() =>
                                onToggleFilter(
                                    "fuelType",
                                    "hybrid"
                                )
                            }></input>
                        {t('fuel_type.hybrid')}
                    </label>


                </div>

            </div>



            <div className="relative w-full flex flex-col gap-[0.625rem] items-left justify-start py-[1.25rem] border-b border-b-[#D9D9D9]">
                <div className="relative w-full flex flex-row gap-[0.625rem] items-center pb-[0.625rem]">
                    <Car size={18} className="shrink-0 text-[var(--accent)]" />
                    <p className="!text-[1.125rem] !font-medium">{t('car_category.title')}</p>
                </div>

                <div className="relative grid grid-cols-2 grid-rows-3 gap-[0.625rem]">
                    <label className="flex flex-row gap-[0.625rem] relative items-center">
                        <input
                            type="checkbox"
                            checked={filters.carCategory.includes(
                                "small_cars"
                            )}
                            onChange={() =>
                                onToggleFilter(
                                    "carCategory",
                                    "small_cars"
                                )
                            }></input>
                        {t('car_category.small_cars')}
                    </label>

                    <label className="flex flex-row gap-[0.625rem] relative items-center">
                        <input
                            type="checkbox"
                            checked={filters.carCategory.includes(
                                "medium_cars"
                            )}
                            onChange={() =>
                                onToggleFilter(
                                    "carCategory",
                                    "medium_cars"
                                )
                            }></input>
                        {t('car_category.medium_cars')}
                    </label>

                    <label className="flex flex-row gap-[0.625rem] relative items-center">
                        <input
                            type="checkbox"
                            checked={filters.carCategory.includes(
                                "suvs"
                            )}
                            onChange={() =>
                                onToggleFilter(
                                    "carCategory",
                                    "suvs"
                                )
                            }></input>
                        {t('car_category.suvs')}
                    </label>

                    <label className="flex flex-row gap-[0.625rem] relative items-center">
                        <input
                            type="checkbox"
                            checked={filters.carCategory.includes(
                                "premium"
                            )}
                            onChange={() =>
                                onToggleFilter(
                                    "carCategory",
                                    "premium"
                                )
                            }></input>
                        {t('car_category.premium')}
                    </label>

                    <label className="flex flex-row gap-[0.625rem] relative items-center">
                        <input
                            type="checkbox"
                            checked={filters.carCategory.includes(
                                "people_carrier"
                            )}
                            onChange={() =>
                                onToggleFilter(
                                    "carCategory",
                                    "people_carrier"
                                )
                            }></input>
                        {t('car_category.people_carrier')}
                    </label>

                    <label className="flex flex-row gap-[0.625rem] relative items-center">
                        <input
                            type="checkbox"
                            checked={filters.carCategory.includes(
                                "minivan"
                            )}
                            onChange={() =>
                                onToggleFilter(
                                    "carCategory",
                                    "minivan"
                                )
                            }></input>
                        {t('car_category.minivan')}
                    </label>

                </div>

            </div>


            <div className="relative w-full flex flex-col gap-[0.625rem] items-left justify-start py-[1.25rem] border-b border-b-[#D9D9D9]">
                <div className="relative w-full flex flex-col gap-[0.625rem]  pb-[0.625rem]">
                    <div className="relative w-full flex flex-row gap-[0.625rem] items-center">
                        <Luggage size={18} className="shrink-0 text-[var(--accent)]" />
                        <p className="!text-[1.125rem] !font-medium">{t('luggage_capacity.title')}</p>
                    </div>
                    <p className="!text-[0.75rem] text-[#6B6B6B]">{t('luggage_capacity.example')}</p>
                </div>

                <div className="relative w-full flex flex-col gap-[0.625rem]">
                    <input
                        type="range"
                        min={0}
                        max={LUGGAGE_OPTIONS.length - 1}
                        step={1}
                        value={luggageIndex}
                        onChange={(event) =>
                            onUpdateFilter(
                                "luggage",
                                LUGGAGE_OPTIONS[Number(event.target.value)]
                            )
                        }
                        className="range-slider"
                        style={{ "--slider-fill": `${(luggageIndex / (LUGGAGE_OPTIONS.length - 1)) * 100}%` } as CSSProperties}
                    />
                    <div className="relative w-full h-[1.25rem]">
                        {LUGGAGE_OPTIONS.map((option, index) => (
                            <p
                                key={option}
                                className="absolute top-0 -translate-x-1/2 !text-[0.875rem] font-medium text-[#6B6B6B]"
                                style={{ left: `calc(11px + (100% - 22px) * ${index / (LUGGAGE_OPTIONS.length - 1)})` }}
                            >
                                {index === LUGGAGE_OPTIONS.length - 1 ? `${option}+` : option}
                            </p>
                        ))}
                    </div>
                </div>

            </div>

            <div className="relative w-full flex flex-col gap-[0.625rem] items-left justify-start py-[1.25rem] border-b border-b-[#D9D9D9]">
                <div className="relative w-full flex flex-row gap-[0.625rem] items-center pb-[0.625rem]">
                    <Users size={18} className="shrink-0 text-[var(--accent)]" />
                    <p className="!text-[1.125rem] !font-medium">{t('seats.title')}</p>
                </div>

                <div className="relative w-full flex flex-col gap-[0.625rem]">
                    <input
                        type="range"
                        min={0}
                        max={SEATS_OPTIONS.length - 1}
                        step={1}
                        value={seatsIndex}
                        onChange={(event) => {
                            const selectedSeats = SEATS_OPTIONS[Number(event.target.value)];
                            onUpdateFilter(
                                "minSeats",
                                Number(event.target.value) === 0 ? null : selectedSeats
                            );
                        }}
                        className="range-slider"
                        style={{ "--slider-fill": `${(seatsIndex / (SEATS_OPTIONS.length - 1)) * 100}%` } as CSSProperties}
                    />
                    <div className="relative w-full h-[1.25rem]">
                        {SEATS_OPTIONS.map((option, index) => (
                            <p
                                key={option}
                                className="absolute top-0 -translate-x-1/2 !text-[0.875rem] font-medium text-[#6B6B6B]"
                                style={{ left: `calc(11px + (100% - 22px) * ${index / (SEATS_OPTIONS.length - 1)})` }}
                            >
                                {index === SEATS_OPTIONS.length - 1 ? `${option}+` : option}
                            </p>
                        ))}
                    </div>
                </div>
            </div>

            <div className="relative w-full flex flex-col gap-[0.625rem] items-left justify-start py-[1.25rem] border-b border-b-[#D9D9D9]">
                <div className="relative w-full flex flex-row gap-[0.625rem] items-center pb-[0.625rem]">
                    <BadgeDollarSign size={18} className="shrink-0 text-[var(--accent)]" />
                    <p className="!text-[1.125rem] !font-medium">{t('price_per_day.title')}</p>
                </div>

                <DualRangeSlider
                    min={PRICE_MIN}
                    max={PRICE_MAX}
                    step={PRICE_STEP}
                    minValue={minPrice}
                    maxValue={maxPrice}
                    onMinChange={(value) =>
                        onUpdateFilter(
                            "minPricePerDay",
                            value <= PRICE_MIN ? null : value
                        )
                    }
                    onMaxChange={(value) =>
                        onUpdateFilter(
                            "maxPricePerDay",
                            value >= PRICE_MAX ? null : value
                        )
                    }
                    formatMinLabel={(value) => `USD ${value}`}
                    formatMaxLabel={(value) =>
                        `USD ${value}${value === PRICE_MAX ? "+" : ""}`
                    }
                />

            </div>






        </div>




    )
}