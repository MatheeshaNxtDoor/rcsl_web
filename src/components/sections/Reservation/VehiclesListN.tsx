"use client";

import { useTranslations } from "next-intl";
import type { Vehicle } from "./types";
import type { FleetLocation } from "@/lib/hq-api/location-fetcher";
import { useState } from "react";

import Button from "@/components/common/Button";
import { BuildingComplex, Check, Info, PlaneTakeoff } from "lucide-react";
import { useCurrency } from "@/context/CurrencyContext";

type VehicleListProps = {
    vehicles: Vehicle[];
    loading: boolean;
    error: string;
    driverAge: number;
    days: number;
    pickupLocation?: FleetLocation | null;
    onSelectVehicle: (vehicle: Vehicle) => void;
};

export default function VehiclesList({
    vehicles,
    loading,
    error,
    driverAge,
    days,
    pickupLocation,
    onSelectVehicle,
}: VehicleListProps) {
    const [expandedVehicleIds, setExpandedVehicleIds] =
        useState<Set<number>>(new Set());
    const t = useTranslations("");
    const { formatCurrency } = useCurrency();

    function toggleVehicleDetails(vehicleId: number) {
        setExpandedVehicleIds((currentIds) => {
            const nextIds = new Set(currentIds);

            if (nextIds.has(vehicleId)) {
                nextIds.delete(vehicleId);
            } else {
                nextIds.add(vehicleId);
            }

            return nextIds;
        });
    }

    if (loading) {
        return (
            <div className="relative flex h-[45.25rem] flex-col items-center justify-center gap-[0.625rem]">
                <div className="relative flex max-w-[40rem] flex-col items-center justify-center gap-[0.625rem]">
                    <h2>{t("reservation_page.page_loading.title")}</h2>
                    <p className="text-center">
                        {t("reservation_page.page_loading.description")}
                    </p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="relative flex h-[45.25rem] flex-col items-center justify-center gap-[0.625rem]">
                <div className="relative flex max-w-[40rem] flex-col items-center justify-center gap-[0.625rem]">
                    <h2>{t("reservation_page.page_error.title")}</h2>
                    <p className="text-center">
                        {t("reservation_page.page_error.description")}
                    </p>
                </div>
            </div>
        );
    }

    if (vehicles.length === 0) {
        return (
            <div className="relative flex h-[45.25rem] flex-col items-center justify-center gap-[0.625rem]">
                <div className="relative flex max-w-[40rem] flex-col items-center justify-center gap-[0.625rem]">
                    <h2>{t("reservation_page.page_not_found.title")}</h2>
                    <p className="text-center">
                        {t("reservation_page.page_not_found.description")}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="relative flex w-full flex-col gap-[1.5625rem]">
            {vehicles.map((vehicle) => {
                const isDetailsExpanded = expandedVehicleIds.has(vehicle.id);

                return (
                    <div
                        key={vehicle.id}
                        className="relative grid min-h-[16.875rem] grid-cols-9 gap-[1.5625rem] rounded-[0.625rem] border border-[#D9D9D9] p-[1.5625rem]"
                    >
                        {/* Column 1: Vehicle image only */}
                        <div className="flex items-center justify-center col-span-3">
                            <img
                                src={vehicle.imageUrl}
                                alt={vehicle.name}
                                className="h-[12.5rem] w-full object-contain"
                            />
                        </div>

                        {/* Column 2: Vehicle name, features, mileage, and included items */}
                        <div className="flex flex-col gap-[1rem] col-span-4 pt-[1.25rem]">
                            <div className="relative flex flex-col gap-[0.625rem]">
                                <h4>{vehicle.name}</h4>
                                <div className="group relative inline-flex w-fit cursor-pointer items-center gap-[0.375rem]">

                                    <p className="!font-medium !text-[#6B6B6B] transition-colors group-hover:text-[#333]">
                                        {t("reservation_page.vehicles_card.similar")}
                                    </p>
                                    <Info
                                        size={15}
                                        className="shrink-0 text-[#6B6B6B] transition-colors group-hover:text-[#601B59]"
                                    />

                                    <div className="invisible pointer-events-none absolute left-0 top-[calc(100%+0.5rem)] z-50 w-[19rem] rounded-[0.5rem] border border-[#D9D9D9] bg-white p-[1rem] opacity-0 shadow-[0_0.5rem_1.5rem_rgba(0,0,0,0.12)] transition-all duration-200 group-hover:pointer-events-auto group-hover:visible group-hover:opacity-100 sm:w-[22rem]">
                                        <div className="absolute -top-1.5 left-3 h-3 w-3 rotate-45 border-l border-t border-[#D9D9D9] bg-white" />
                                        <p className="relative mb-[0.375rem] !text-[0.875rem] !font-semibold !text-[#1f1f1f]">
                                            {t("reservation_page.vehicles_card.similar_tooltip.title")}
                                        </p>
                                        <p className="relative !text-[0.8125rem] !font-normal leading-relaxed !text-[#555]">
                                            {t("reservation_page.vehicles_card.similar_tooltip.description")}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-row gap-[1.5625rem]">
                                <div className="flex items-center gap-[0.3125rem]">
                                    <img src="https://website-files.dayarathna.me/rcsl/reservation/icons/air_conditioning.png" alt="Air conditioning" className="h-[1.5625rem] object-contain" />
                                    <p className="!text-[0.8125rem]">{vehicle.airConditioning ? "A/C" : "NO"}</p>
                                </div>
                                <div className="flex items-center gap-[0.3125rem]">
                                    <img src="https://website-files.dayarathna.me/rcsl/reservation/icons/doors.png" alt="Doors" className="h-[1.5625rem] object-contain" />
                                    <p className="!text-[0.8125rem]">{vehicle.doors}</p>
                                </div>
                                <div className="flex items-center gap-[0.3125rem]">
                                    <img src="https://website-files.dayarathna.me/rcsl/reservation/icons/seats.png" alt="Seats" className="h-[1.5625rem] object-contain" />
                                    <p className="!text-[0.8125rem]">{vehicle.seats}</p>
                                </div>
                                <div className="flex items-center gap-[0.3125rem]">
                                    <img src="https://website-files.dayarathna.me/rcsl/reservation/icons/transmission.png" alt="Transmission" className="h-[1.5625rem] object-contain" />
                                    <p className="!text-[0.8125rem]">{vehicle.transmission === "automatic" ? "AUTO" : "MAN"}</p>
                                </div>
                                <div className="flex items-center gap-[0.3125rem]">
                                    <img src="https://website-files.dayarathna.me/rcsl/reservation/icons/suitcases.png" alt="Luggage capacity" className="h-[1.5625rem] object-contain" />
                                    <p className="!text-[0.8125rem]">{vehicle.luggageCapacity}</p>
                                </div>
                            </div>

                            <div className="flex flex-col gap-[0.625rem]">
                                {pickupLocation && (
                                    <div className="relative flex flex-row items-center gap-[0.3125rem]">
                                        {pickupLocation.is_airport ? (
                                            <div className="flex flex-row items-center gap-[0.3125rem]">
                                                <PlaneTakeoff color="#601B59" className="shrink-0" />
                                                <div className="flex flex-col items-start">
                                                    <p className="!font-medium !text-[#601B59]">
                                                        {pickupLocation.name}{" "}
                                                    </p>
                                                    <p className="!text-[#333]">{t("reservation_page.vehicles_card.desk_in_terminal")}</p>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex flex-row items-center gap-[0.3125rem]">
                                                <BuildingComplex color="#601B59" className="shrink-0" />
                                                <p className="!font-medium !text-[#601B59]">
                                                    {pickupLocation.name}{" "}
                                                    <span className="!font-normal !text-[#333]">
                                                        - {t("reservation_page.vehicles_card.meet_and_greet")}
                                                    </span>
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {vehicle.dailyDistanceLimit > 0 ? (
                                    <div className="flex flex-row gap-[0.3125rem]">
                                        <Check color="#601B59" />
                                        <p>
                                            {t("reservation_page.vehicles_card.included_mileage", {
                                                distance: `${vehicle.dailyDistanceLimit * days}`,
                                            })}
                                        </p>
                                    </div>
                                ) : (
                                    <div className="flex flex-row gap-[0.3125rem]">
                                        <Check color="#601B59" />
                                        <p>{t("reservation_page.vehicles_card.unlimited_mileage")}</p>
                                    </div>
                                )}
                                <div className="flex flex-row gap-[0.3125rem]">
                                    <Check color="#601B59" />
                                    <p>{t("reservation_page.vehicles_card.instant_confirmation")}</p>
                                </div>
                                <div className="flex flex-row gap-[0.3125rem]">
                                    <Check color="#601B59" />
                                    <p>{t("reservation_page.vehicles_card.low_deposit")}</p>
                                </div>
                            </div>
                        </div>

                        {/* Column 3: Price and action */}
                        <div className="flex flex-col justify-center col-span-2 pt-[1.25rem]">
                            <div className="flex flex-col gap-[0.625rem]">
                                <p>{t("reservation_page.vehicles_card.total_for_n_days", { days })}</p>
                                <h5>{formatCurrency(vehicle.totalPriceWithoutTaxes)}</h5>
                                <p>{t("reservation_page.vehicles_card.day", { amount: formatCurrency(vehicle.baseDailyPrice) })}</p>
                                <p className="!font-medium !text-[#601B59]">
                                    {t("reservation_page.vehicles_card.free_cancellation")}
                                </p>

                                {vehicle.minimumDriverAge <= driverAge ? (
                                    <Button
                                        variant="primary"
                                        type="button"
                                        onClick={() => onSelectVehicle(vehicle)}
                                        className="w-full"
                                    >
                                        {t("reservation_page.select_vehicle")}
                                    </Button>
                                ) : (
                                    <p className="!font-medium text-[#8B0000]">
                                        {t("reservation_page.vehicles_card.minimum_age")}: {vehicle.minimumDriverAge}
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
