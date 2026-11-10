'use client';

import { useState, useEffect, useMemo, type CSSProperties } from "react";
import type { Filters, Vehicle } from "./types";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCurrency } from "@/context/CurrencyContext";
import { Cog, Fuel, Car, Luggage, BadgeDollarSign, Gauge, Users } from "lucide-react";

type FilterArrayKey =
    | "transmission"
    | "fuelType"
    | "carCategory";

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
    vehicles?: Vehicle[];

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

interface PriceFilterSectionProps {
    filters: Filters;
    vehicles?: Vehicle[];
    onUpdateFilter: <K extends keyof Filters>(key: K, value: Filters[K]) => void;
    t: (key: string) => string;
}

function PriceFilterSection({
    filters,
    vehicles,
    onUpdateFilter,
    t,
}: PriceFilterSectionProps) {
    const { selectedCurrency, rates, currencyInfo } = useCurrency();
    const rate = rates[selectedCurrency] && rates[selectedCurrency] > 0 ? rates[selectedCurrency] : 1;
    const currencyDecimals = currencyInfo?.fractionDigits ?? (selectedCurrency === 'JPY' ? 0 : 2);

    const priceFilterType = filters.priceFilterType ?? 'per_day';
    const isPerTrip = priceFilterType === 'per_trip';

    // Dynamic price bounds in USD from vehicles
    const dailyPrices = useMemo(() => {
        if (!vehicles || vehicles.length === 0) return [15, 150];
        const prices = vehicles
            .map((v) => v.baseDailyPrice)
            .filter((p): p is number => typeof p === 'number' && !isNaN(p) && p > 0);
        return prices.length > 0 ? prices : [15, 150];
    }, [vehicles]);

    const tripPrices = useMemo(() => {
        if (!vehicles || vehicles.length === 0) return [50, 1000];
        const prices = vehicles
            .map((v) => (v.totalPriceWithoutTaxes && v.totalPriceWithoutTaxes > 0 ? v.totalPriceWithoutTaxes : v.baseDailyPrice))
            .filter((p): p is number => typeof p === 'number' && !isNaN(p) && p > 0);
        return prices.length > 0 ? prices : [50, 1000];
    }, [vehicles]);

    const minDailyUSD = Math.min(...dailyPrices);
    const maxDailyUSD = Math.max(...dailyPrices);

    const minTripUSD = Math.min(...tripPrices);
    const maxTripUSD = Math.max(...tripPrices);

    const minBoundUSD = isPerTrip ? minTripUSD : minDailyUSD;
    const maxBoundUSD = isPerTrip ? maxTripUSD : maxDailyUSD;

    // Exact minimum and maximum in selected currency from the current query (unrounded)
    const exactMinInCurrency = Number((minBoundUSD * rate).toFixed(currencyDecimals));
    const exactMaxInCurrency = Number((maxBoundUSD * rate).toFixed(currencyDecimals));

    const minBoundInCurrency = exactMinInCurrency;
    const maxBoundInCurrency =
        exactMinInCurrency === exactMaxInCurrency
            ? exactMinInCurrency + (currencyDecimals === 0 ? 1 : 0.01)
            : exactMaxInCurrency;

    const step = currencyDecimals === 0 ? 1 : 0.01;

    // Current values in USD from filters
    const currentMinUSD = isPerTrip ? (filters.minPricePerTrip ?? null) : (filters.minPricePerDay ?? null);
    const currentMaxUSD = isPerTrip ? (filters.maxPricePerTrip ?? null) : (filters.maxPricePerDay ?? null);

    // Current values in selected currency
    const currentMinInCurrency = currentMinUSD !== null
        ? Math.max(minBoundInCurrency, Math.min(maxBoundInCurrency, Number((currentMinUSD * rate).toFixed(currencyDecimals))))
        : minBoundInCurrency;

    const currentMaxInCurrency = currentMaxUSD !== null
        ? Math.min(maxBoundInCurrency, Math.max(minBoundInCurrency, Number((currentMaxUSD * rate).toFixed(currencyDecimals))))
        : maxBoundInCurrency;

    // Manual input strings state
    const [minInput, setMinInput] = useState<string>(() => currentMinInCurrency.toFixed(currencyDecimals));
    const [maxInput, setMaxInput] = useState<string>(() => currentMaxInCurrency.toFixed(currencyDecimals));
    const [isMinFocused, setIsMinFocused] = useState(false);
    const [isMaxFocused, setIsMaxFocused] = useState(false);
    const [activeThumb, setActiveThumb] = useState<'min' | 'max' | null>(null);

    useEffect(() => {
        if (!isMinFocused) {
            setMinInput(currentMinInCurrency.toFixed(currencyDecimals));
        }
    }, [currentMinInCurrency, currencyDecimals, isMinFocused]);

    useEffect(() => {
        if (!isMaxFocused) {
            setMaxInput(currentMaxInCurrency.toFixed(currencyDecimals));
        }
    }, [currentMaxInCurrency, currencyDecimals, isMaxFocused]);

    const handleMinInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setMinInput(val);
        const num = parseFloat(val);
        if (!isNaN(num) && num >= minBoundInCurrency && num <= currentMaxInCurrency - step) {
            const usdVal = num / rate;
            onUpdateFilter(isPerTrip ? 'minPricePerTrip' : 'minPricePerDay', usdVal);
        }
    };

    const handleMinInputBlur = () => {
        setIsMinFocused(false);
        const num = parseFloat(minInput);
        if (isNaN(num) || num <= minBoundInCurrency + 0.0001) {
            onUpdateFilter(isPerTrip ? 'minPricePerTrip' : 'minPricePerDay', null);
            setMinInput(minBoundInCurrency.toFixed(currencyDecimals));
        } else {
            const clamped = Math.max(minBoundInCurrency, Math.min(num, currentMaxInCurrency - step));
            const usdVal = clamped / rate;
            onUpdateFilter(isPerTrip ? 'minPricePerTrip' : 'minPricePerDay', usdVal);
            setMinInput(clamped.toFixed(currencyDecimals));
        }
    };

    const handleMaxInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setMaxInput(val);
        const num = parseFloat(val);
        if (!isNaN(num) && num <= maxBoundInCurrency && num >= currentMinInCurrency + step) {
            const usdVal = num / rate;
            onUpdateFilter(isPerTrip ? 'maxPricePerTrip' : 'maxPricePerDay', usdVal);
        }
    };

    const handleMaxInputBlur = () => {
        setIsMaxFocused(false);
        const num = parseFloat(maxInput);
        if (isNaN(num) || num >= maxBoundInCurrency - 0.0001) {
            onUpdateFilter(isPerTrip ? 'maxPricePerTrip' : 'maxPricePerDay', null);
            setMaxInput(maxBoundInCurrency.toFixed(currencyDecimals));
        } else {
            const clamped = Math.min(maxBoundInCurrency, Math.max(num, currentMinInCurrency + step));
            const usdVal = clamped / rate;
            onUpdateFilter(isPerTrip ? 'maxPricePerTrip' : 'maxPricePerDay', usdVal);
            setMaxInput(clamped.toFixed(currencyDecimals));
        }
    };

    const handleSliderMinChange = (val: number) => {
        const nextMin = Math.min(val, currentMaxInCurrency - step);
        const formatted = Number(nextMin.toFixed(currencyDecimals));
        setMinInput(formatted.toFixed(currencyDecimals));
        if (formatted <= minBoundInCurrency + 0.0001) {
            onUpdateFilter(isPerTrip ? 'minPricePerTrip' : 'minPricePerDay', null);
        } else {
            onUpdateFilter(isPerTrip ? 'minPricePerTrip' : 'minPricePerDay', formatted / rate);
        }
    };

    const handleSliderMaxChange = (val: number) => {
        const nextMax = Math.max(val, currentMinInCurrency + step);
        const formatted = Number(nextMax.toFixed(currencyDecimals));
        setMaxInput(formatted.toFixed(currencyDecimals));
        if (formatted >= maxBoundInCurrency - 0.0001) {
            onUpdateFilter(isPerTrip ? 'maxPricePerTrip' : 'maxPricePerDay', null);
        } else {
            onUpdateFilter(isPerTrip ? 'maxPricePerTrip' : 'maxPricePerDay', formatted / rate);
        }
    };

    const minRatio = Math.max(
        0,
        Math.min(1, (currentMinInCurrency - minBoundInCurrency) / (maxBoundInCurrency - minBoundInCurrency || 1))
    );
    const maxRatio = Math.max(
        0,
        Math.min(1, (currentMaxInCurrency - minBoundInCurrency) / (maxBoundInCurrency - minBoundInCurrency || 1))
    );

    return (
        <div className="relative w-full flex flex-col gap-3 items-left justify-start py-[1.25rem] border-b border-b-[#D9D9D9]">
            {/* Header */}
            <div className="relative w-full flex flex-row gap-[0.625rem] items-center">
                <BadgeDollarSign size={18} className="shrink-0 text-[var(--accent)]" />
                <p className="!text-[1.125rem] !font-medium">{t('price_range.title')}</p>
            </div>

            {/* Checkboxes for Per trip / Per day */}
            <div className="grid grid-cols-2 gap-[0.625rem]">
                <label className="flex flex-row gap-[0.625rem] relative items-center cursor-pointer select-none">
                    <input
                        type="checkbox"
                        checked={isPerTrip}
                        onChange={() => onUpdateFilter('priceFilterType', isPerTrip ? 'per_day' : 'per_trip')}
                        className="accent-[#601B59] cursor-pointer"
                    />
                    {t('price_range.per_trip')}
                </label>

                <label className="flex flex-row gap-[0.625rem] relative items-center cursor-pointer select-none">
                    <input
                        type="checkbox"
                        checked={!isPerTrip}
                        onChange={() => onUpdateFilter('priceFilterType', !isPerTrip ? 'per_trip' : 'per_day')}
                        className="accent-[#601B59] cursor-pointer"
                    />
                    {t('price_range.per_day')}
                </label>
            </div>

            {/* Manual Input Fields for Minimum and Maximum */}
            <div className="grid grid-cols-2 gap-2.5">
                <div className="flex flex-col gap-1">
                    <label className="text-[0.75rem] font-medium text-[#6B6B6B]">
                        {t('price_range.minimum')}
                    </label>
                    <div className="relative flex items-center h-[2.375rem] rounded-[0.5rem] border border-[#D9D9D9] bg-white px-2.5 focus-within:border-[#601B59] focus-within:ring-1 focus-within:ring-[#601B59] transition-all">
                        <span className="text-[0.75rem] font-bold text-[#8C8C8C] select-none shrink-0 pr-1.5 border-r border-[#EBEBEB]">
                            {selectedCurrency}
                        </span>
                        <input
                            type="text"
                            inputMode="decimal"
                            value={minInput}
                            onFocus={() => setIsMinFocused(true)}
                            onChange={handleMinInputChange}
                            onBlur={handleMinInputBlur}
                            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                            className="w-full pl-2 text-[0.875rem] font-medium text-[#1A1A1A] bg-transparent focus:outline-none"
                        />
                    </div>
                </div>

                <div className="flex flex-col gap-1">
                    <label className="text-[0.75rem] font-medium text-[#6B6B6B]">
                        {t('price_range.maximum')}
                    </label>
                    <div className="relative flex items-center h-[2.375rem] rounded-[0.5rem] border border-[#D9D9D9] bg-white px-2.5 focus-within:border-[#601B59] focus-within:ring-1 focus-within:ring-[#601B59] transition-all">
                        <span className="text-[0.75rem] font-bold text-[#8C8C8C] select-none shrink-0 pr-1.5 border-r border-[#EBEBEB]">
                            {selectedCurrency}
                        </span>
                        <input
                            type="text"
                            inputMode="decimal"
                            value={maxInput}
                            onFocus={() => setIsMaxFocused(true)}
                            onChange={handleMaxInputChange}
                            onBlur={handleMaxInputBlur}
                            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                            className="w-full pl-2 text-[0.875rem] font-medium text-[#1A1A1A] bg-transparent focus:outline-none"
                        />
                    </div>
                </div>
            </div>

            {/* Dual Range Slider */}
            <div className="relative w-full flex flex-col gap-1.5 pt-1">
                <div className="relative w-full h-[1.375rem]">
                    <div className="absolute top-1/2 -translate-y-1/2 w-full h-[0.375rem] rounded-full bg-[#E8E8E8]" />
                    <div
                        className="absolute top-1/2 -translate-y-1/2 h-[0.375rem] rounded-full bg-[var(--accent)]"
                        style={{
                            left: `calc(11px + (100% - 22px) * ${minRatio})`,
                            width: `calc((100% - 22px) * ${maxRatio - minRatio})`,
                        }}
                    />
                    <input
                        type="range"
                        min={minBoundInCurrency}
                        max={maxBoundInCurrency}
                        step={step}
                        value={currentMaxInCurrency}
                        onMouseDown={() => setActiveThumb('max')}
                        onTouchStart={() => setActiveThumb('max')}
                        onChange={(e) => handleSliderMaxChange(Number(e.target.value))}
                        className="dual-range-input"
                        style={{ zIndex: activeThumb === 'max' ? 10 : 6 }}
                    />
                    <input
                        type="range"
                        min={minBoundInCurrency}
                        max={maxBoundInCurrency}
                        step={step}
                        value={currentMinInCurrency}
                        onMouseDown={() => setActiveThumb('min')}
                        onTouchStart={() => setActiveThumb('min')}
                        onChange={(e) => handleSliderMinChange(Number(e.target.value))}
                        className="dual-range-input"
                        style={{
                            zIndex: activeThumb === 'min' || currentMinInCurrency > maxBoundInCurrency - 2 * step ? 10 : 5,
                        }}
                    />
                </div>

                <div className="relative w-full flex flex-row justify-between pt-0.5">
                    <p className="!text-[0.75rem] font-medium text-[#8C8C8C]">
                        {selectedCurrency} {minBoundInCurrency.toFixed(currencyDecimals)}
                    </p>
                    <p className="!text-[0.75rem] font-medium text-[#8C8C8C]">
                        {selectedCurrency} {maxBoundInCurrency.toFixed(currencyDecimals)}
                    </p>
                </div>
            </div>
        </div>
    );
}

export default function FiltersCard({
    filters,
    vehicles,
    onToggleFilter,
    onUpdateFilter,
    onReset,
}: FiltersCardProps) {

    const t = useTranslations('reservation_page.filters')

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

            <PriceFilterSection
                filters={filters}
                vehicles={vehicles}
                onUpdateFilter={onUpdateFilter}
                t={t}
            />






        </div>




    )
}