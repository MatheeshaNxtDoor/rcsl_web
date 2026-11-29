"use client";

import { useTranslations } from "next-intl";
import type { UpdateVehicle } from "./types";
import type { FleetLocation } from "@/lib/hq-api/location-fetcher";

import Button from "@/components/common/Button";
import { BuildingComplex, Check, Info, PlaneTakeoff } from "lucide-react";
import { useCurrency } from "@/context/CurrencyContext";

type VehicleListProps = {
    vehicles: UpdateVehicle[];
    loading: boolean;
    error: string;
    driverAge: number;
    days: number;
    pickupLocation?: FleetLocation | null;
    /** Vehicle class the booking currently uses — shown with a badge. */
    currentVehicleClassId: number | null;
    onSelectVehicle: (vehicle: UpdateVehicle) => void;
};

export default function VehiclesList({
    vehicles,
    loading,
    error,
    driverAge,
    days,
    pickupLocation,
    currentVehicleClassId,
    onSelectVehicle,
}: VehicleListProps) {
    const t = useTranslations('');
    const { formatCurrency } = useCurrency();

    if (loading) {
        return (
            <div className="relative h-[45.25rem] flex flex-col items-center justify-center gap-[0.625rem]">
                <div className="relative max-w-[40rem] flex flex-col items-center justify-center gap-[0.625rem]">
                    <h2>{t('reservation_page.page_loading.title')}</h2>
                    <p className="text-center">{t('reservation_page.page_loading.description')}</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="relative h-[45.25rem] flex flex-col items-center justify-center gap-[0.625rem]">
                <div className="relative max-w-[40rem] flex flex-col items-center justify-center gap-[0.625rem]">
                    <h2>{t('reservation_page.page_error.title')}</h2>
                    <p className="text-center">{t('reservation_page.page_error.description')}</p>
                </div>
            </div>
        );
    }

    const displayedVehicles = vehicles.filter(
        (v) => (v.quantity ?? 1) > 0 || v.id === currentVehicleClassId
    );

    if (displayedVehicles.length === 0) {
        return (
            <div className="relative h-[45.25rem] flex flex-col items-center justify-center gap-[0.625rem]">
                <div className="relative max-w-[40rem] flex flex-col items-center justify-center gap-[0.625rem]">
                    <h2>{t('reservation_page.page_not_found.title')}</h2>
                    <p className="text-center">{t('reservation_page.page_not_found.description')}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="relative flex flex-col gap-[1.5625rem] w-full">
            {displayedVehicles.map((vehicle) => {
                const isCurrentVehicle = vehicle.id === currentVehicleClassId;

                return (
                    <div
                        key={vehicle.id}
                        className="flex flex-col lg:grid lg:grid-cols-4 relative min-h-[16.875rem] rounded-[0.625rem] border border-[#D9D9D9] p-4 lg:px-[1.5625rem] lg:pt-[1.5625rem] gap-4 lg:gap-0"
                    >
                        <div className="lg:col-span-3 flex flex-col gap-[0.625rem] lg:pr-[1.25rem] lg:border-r lg:border-[#D9D9D9]">
                            <div className="relative flex flex-col sm:grid sm:grid-cols-2 gap-4 lg:gap-[1.5625rem]">
                                <div className="col-span-1 flex flex-col h-full">
                                    <div className="flex flex-col gap-[1rem]">
                                        <div className="relative flex flex-col gap-[0.625rem]">
                                            <div className="flex flex-wrap items-center gap-[0.625rem]">
                                                <h4>{vehicle.name}</h4>
                                                {isCurrentVehicle && (
                                                    <span className="rounded-[0.3125rem] bg-[#761B6F] px-[0.5rem] py-[0.1875rem] !text-[0.75rem] !font-medium !text-white">
                                                        {t('reservation_update.current_vehicle')}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="group relative inline-flex items-center gap-[0.375rem] w-fit cursor-pointer">
                                                <p className="!font-medium !text-[#6B6B6B] group-hover:text-[#333] transition-colors">
                                                    {t('reservation_page.vehicles_card.similar')}
                                                </p>
                                                <Info size={15} className="shrink-0 text-[#6B6B6B] group-hover:text-[#601B59] transition-colors" />

                                                {/* Hover Info Tooltip */}
                                                <div className="pointer-events-none opacity-0 invisible group-hover:opacity-100 group-hover:visible group-hover:pointer-events-auto transition-all duration-200 absolute left-0 top-[calc(100%+0.5rem)] z-50 w-[19rem] sm:w-[22rem] rounded-[0.5rem] border border-[#D9D9D9] bg-white p-[1rem] shadow-[0_0.5rem_1.5rem_rgba(0,0,0,0.12)]">
                                                    <div className="absolute -top-1.5 left-3 w-3 h-3 bg-white border-t border-l border-[#D9D9D9] rotate-45" />
                                                    <p className="relative !text-[0.875rem] !font-semibold !text-[#1f1f1f] mb-[0.375rem]">
                                                        {t('reservation_page.vehicles_card.similar_tooltip.title')}
                                                    </p>
                                                    <p className="relative !text-[0.8125rem] !font-normal !text-[#555] leading-relaxed">
                                                        {t('reservation_page.vehicles_card.similar_tooltip.description')}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="relative flex flex-wrap items-center gap-3 sm:gap-[1.5625rem]">
                                            <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                                                <img
                                                    src="https://website-files.dayarathna.me/rcsl/reservation/icons/air_conditioning.png"
                                                    alt="Air conditioning"
                                                    className="h-[1rem] object-contain"
                                                />
                                                <p className="!text-[0.8125rem]">
                                                    {vehicle.airConditioning ? "A/C" : "NO"}
                                                </p>
                                            </div>
                                            <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                                                <img
                                                    src="https://website-files.dayarathna.me/rcsl/reservation/icons/doors.png"
                                                    alt="Doors"
                                                    className="h-[1rem] object-contain"
                                                />
                                                <p className="!text-[0.8125rem]">{vehicle.doors}</p>
                                            </div>
                                            <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                                                <img
                                                    src="https://website-files.dayarathna.me/rcsl/reservation/icons/seats.png"
                                                    alt="Seats"
                                                    className="h-[1rem] object-contain"
                                                />
                                                <p className="!text-[0.8125rem]">{vehicle.seats}</p>
                                            </div>
                                            <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                                                <img
                                                    src="https://website-files.dayarathna.me/rcsl/reservation/icons/transmission.png"
                                                    alt="Transmission"
                                                    className="h-[1rem] object-contain"
                                                />
                                                <p className="!text-[0.8125rem]">
                                                    {vehicle.transmission === "automatic" ? "AUTO" : "MAN"}
                                                </p>
                                            </div>
                                            <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                                                <img
                                                    src="https://website-files.dayarathna.me/rcsl/reservation/icons/suitcases.png"
                                                    alt="Luggage capacity"
                                                    className="h-[1rem] object-contain"
                                                />
                                                <p className="!text-[0.8125rem]">{vehicle.luggageCapacity}</p>
                                            </div>
                                        </div>
                                    </div>

                                    <img
                                        src={vehicle.imageUrl}
                                        alt={vehicle.name}
                                        className="self-center sm:self-start w-full max-w-[18rem] sm:max-w-none h-[10rem] sm:h-[12.5rem] object-contain my-2 sm:my-0"
                                    />
                                </div>

                                <div className="flex flex-col justify-center gap-[0.625rem]">
                                    {pickupLocation && (
                                        <div className="relative flex flex-row items-center gap-[0.3125rem]">
                                            {pickupLocation.is_airport ? (
                                                <div className="flex flex-row gap-[0.3125rem]">
                                                    <PlaneTakeoff color="#601B59" className="shrink-0" />
                                                    <div className="flex flex-col">
                                                        <p className="!font-semibold !text-[#601B59]">
                                                            {pickupLocation.name}{' '}
                                                        </p>
                                                        <p className="!text-[0.875rem]">{t('reservation_page.vehicles_card.meet_and_greet')}</p>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="flex flex-row gap-[0.3125rem]">
                                                    <BuildingComplex color="#601B59" className="shrink-0" />
                                                    <div className="flex flex-col">
                                                        <p className="!font-semibold !text-[#601B59]">
                                                            {pickupLocation.name}{' '}
                                                        </p>
                                                        <p className="!text-[0.875rem]">{t('reservation_page.vehicles_card.meet_and_greet')}</p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Daily Distance Limit */}
                                    {vehicle.dailyDistanceLimit > 0 ? (
                                        <div className="relative flex flex-row gap-[0.3125rem]">
                                            <Check color="#601B59" className="shrink-0 mt-0.5" />
                                            <div className="flex flex-col">
                                                <p className="">
                                                    {t('reservation_page.vehicles_card.included_mileage', {
                                                        distance: `${vehicle.dailyDistanceLimit * days}`,
                                                    })}
                                                </p>
                                                {vehicle.distance_extra_price != null && vehicle.distance_extra_price > 0 && (
                                                    <p className="!text-[0.875rem] text-[#6B6B6B]">
                                                        {t('reservation_page.vehicles_card.extra_distance_price', {
                                                            amount: formatCurrency(vehicle.distance_extra_price),
                                                        })}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="relative flex flex-row gap-[0.3125rem]">
                                            <Check color="#601B59" />
                                            <p className="">
                                                {t('reservation_page.vehicles_card.unlimited_mileage')}
                                            </p>
                                        </div>
                                    )}
                                    <div className="relative flex flex-row gap-[0.3125rem]">
                                        <Check color="#601B59" />
                                        <p>{t('reservation_page.vehicles_card.instant_confirmation')}</p>
                                    </div>
                                    <div className="relative flex flex-row gap-[0.3125rem]">
                                        <Check color="#601B59" />
                                        <p>{t('reservation_page.vehicles_card.low_deposit')}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="lg:col-span-1 flex flex-col justify-center pt-4 lg:pt-0 border-t border-[#D9D9D9] lg:border-t-0 lg:pl-[1.25rem]">
                            <div className="flex flex-col gap-[0.625rem]">
                                {vehicle.recommended && (
                                    <span className="w-fit rounded-full bg-[#761B6F]/10 px-2.5 py-0.5 text-xs font-semibold text-[#761B6F]">
                                        {t('reservation_page.recommended')}
                                    </span>
                                )}
                                <div className="flex flex-row lg:flex-col justify-between items-baseline lg:items-start gap-1">
                                    <p className="!text-[0.875rem] text-[#6B6B6B]">{t('reservation_page.vehicles_card.total_for_n_days', { days })}</p>
                                    <h5 className="!text-[1.25rem] lg:!text-[1.5rem]">{formatCurrency(vehicle.totalPrice)}</h5>
                                </div>
                                <div className="flex flex-row lg:flex-col justify-between items-center lg:items-start">
                                    <p className="!text-[0.8125rem] text-[#6B6B6B]">
                                        {t('reservation_page.vehicles_card.day', {
                                            amount: formatCurrency(vehicle.baseDailyPriceWithTaxes),
                                        })}
                                    </p>
                                    <p className="!text-[#601B59] !font-medium !text-[0.875rem]">
                                        {t('reservation_page.vehicles_card.free_cancellation')}
                                    </p>
                                </div>

                                {vehicle.notAvailable || (vehicle.quantity === 0 && !isCurrentVehicle) ? (
                                    <Button
                                        variant="primary"
                                        type="button"
                                        disabled
                                        className="w-full mt-2 lg:mt-0 !bg-[#E5E5E5] !text-[#737373] !border-[#D4D4D4] hover:!bg-[#E5E5E5] hover:!text-[#737373] hover:!border-[#D4D4D4] cursor-not-allowed opacity-80"
                                    >
                                        {t('reservation_page.vehicles_card.not_available')}
                                    </Button>
                                ) : vehicle.minimumDriverAge <= driverAge ? (
                                    <Button
                                        variant="primary"
                                        type="button"
                                        onClick={() => onSelectVehicle(vehicle)}
                                        className="w-full mt-2 lg:mt-0"
                                    >
                                        {t('reservation_page.select_vehicle')}
                                    </Button>
                                ) : (
                                    <p className="text-[#8B0000] !font-medium">
                                        {t('reservation_page.vehicles_card.minimum_age')}: {vehicle.minimumDriverAge}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
