"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import Button from "@/components/common/Button";
import { formatPrice } from "@/lib/format-price";
import type { UpdateVehicle } from "./types";

type VehicleListProps = {
    vehicles: UpdateVehicle[];
    loading: boolean;
    error: string;
    driverAge: number;
    /** Vehicle class the booking currently uses — shown with a badge. */
    currentVehicleClassId: number | null;
    /**
     * True when the selected rental dates match the booking's original
     * dates. The current vehicle's OTA "unavailability" is then just
     * the user's own reservation holding the unit, so it stays
     * selectable despite the status.
     */
    allowCurrentVehicle: boolean;
    /** Selected rental window, shown on unavailable vehicles. */
    pickUpDate: string;
    returnDate: string;
    onSelectVehicle: (vehicle: UpdateVehicle) => void;
};

export default function VehiclesList({
    vehicles,
    loading,
    error,
    driverAge,
    currentVehicleClassId,
    allowCurrentVehicle,
    pickUpDate,
    returnDate,
    onSelectVehicle,
}: VehicleListProps) {
    const [expandedVehicleIds, setExpandedVehicleIds] =
        useState<Set<number>>(new Set());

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

    const t = useTranslations('')

    if (loading) {
        return <div className="relative h-[45.25rem] flex flex-col items-center justify-center gap-[0.625rem]">
            <div className="relative max-w-[40rem] flex flex-col items-center justify-center gap-[0.625rem]">
            <h2>{t('reservation_page.page_loading.title')}</h2>
            <p className="text-center">{t('reservation_page.page_loading.description')}</p>
            </div>
        </div>;
    }

    if (error) {
        return <div className="relative h-[45.25rem] flex flex-col items-center justify-center gap-[0.625rem]">
            <div className="relative max-w-[40rem] flex flex-col items-center justify-center gap-[0.625rem]">
            <h2>{t('reservation_page.page_error.title')}</h2>
            <p className="text-center">{t('reservation_page.page_error.description')}</p>
            </div>
        </div>;
    }

    if (vehicles.length == 0) {
        return <div className="relative h-[45.25rem] flex flex-col items-center justify-center gap-[0.625rem]">
            <div className="relative max-w-[40rem] flex flex-col items-center justify-center gap-[0.625rem]">
            <h2>{t('reservation_page.page_not_found.title')}</h2>
            <p className="text-center">{t('reservation_page.page_not_found.description')}</p>
            </div>
        </div>;
    }

    return (

        <div>
            {vehicles.map((vehicle) => {
                const isDetailsExpanded =
                    expandedVehicleIds.has(vehicle.id);

                const isCurrentVehicle = vehicle.id === currentVehicleClassId;

                // Unavailable for everyone else, but the user's own
                // booking holds this class for these same dates.
                const canSelectDespiteAvailability =
                    isCurrentVehicle && allowCurrentVehicle;

                const isUnavailable =
                    !vehicle.available && !canSelectDespiteAvailability;

                return (
            <div key={vehicle.id} className="relative grid min-h-[16.875rem] grid-cols-8 gap-[1.5625rem] border-b border-b-[#D9D9D9] mt-[1.5625rem]">
                <div className="col-span-3 flex h-full flex-col">
                    <div
                        aria-hidden="true"
                        className={`w-full transition-[flex-grow] duration-300 ease-in-out ${
                            isDetailsExpanded ? "grow-0" : "grow"
                        }`}
                    />

                    <img
                        src={vehicle.imageUrl}
                        alt={vehicle.name}
                        className="self-start"
                    />

                    <div
                        aria-hidden="true"
                        className={`w-full transition-[flex-grow] duration-300 ease-in-out ${
                            isDetailsExpanded ? "grow-0" : "grow"
                        }`}
                    />
                </div>

                <div className="col-span-3 flex h-full flex-col justify-center gap-[1.5625rem] p-[0.625rem] ">


                    <div className="relative flex flex-col gap-[0.625rem]">
                        <div className="flex flex-wrap items-center gap-[0.625rem]">
                            <h4>{vehicle.name}</h4>
                            {isCurrentVehicle && (
                                <span className="rounded-[0.3125rem] bg-[#761B6F] px-[0.5rem] py-[0.1875rem] !text-[0.75rem] !font-medium !text-white">
                                    {t('reservation_update.current_vehicle')}
                                </span>
                            )}
                        </div>
                        <p className="!font-medium">{t('reservation_page.vehicles_card.similar')}</p>
                    </div>

                    <div className="relative flex flex-row items-center justify-between">
                        <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                            <img src="/images/reservation/icons/air_conditioning.png" alt="" className="h-[1.5625rem] object-contain" />
                            <p className="!text-[0.8125rem]">{vehicle.airConditioning ? "A/C" : "NO"}</p>
                        </div>
                        <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                            <img src="/images/reservation/icons/doors.png" alt="" className="h-[1.5625rem] object-contain" />
                            <p className="!text-[0.8125rem]">{vehicle.doors}</p>
                        </div>
                        <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                            <img src="/images/reservation/icons/seats.png" alt="" className="h-[1.5625rem] object-contain" />
                            <p className="!text-[0.8125rem]">{vehicle.seats}</p>
                        </div>
                        <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                            <img src="/images/reservation/icons/transmission.png" alt="" className="h-[1.5625rem] object-contain" />
                            <p className="!text-[0.8125rem]">{vehicle.transmission === "automatic" ? "AUTO" : "MAN"}</p>
                        </div>
                        <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                            <img src="/images/reservation/icons/suitcases.png" alt="" className="h-[1.5625rem] object-contain" />
                            <p className="!text-[0.8125rem]">{vehicle.luggageCapacity}</p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => toggleVehicleDetails(vehicle.id)}
                        aria-expanded={isDetailsExpanded}
                        aria-controls={`vehicle-details-${vehicle.id}`}
                        className="flex w-fit items-center gap-3 rounded-full py-3 text-left text-sm font-medium text-black"
                        >
                        <span
                            aria-hidden="true"
                            className={`h-0 w-0 border-l-[0.4rem] border-r-[0.4rem] border-t-[0.55rem] border-l-transparent border-r-transparent border-t-[#601B59] transition-transform ${
                            isDetailsExpanded ? "rotate-180" : ""
                            }`}
                        />

                        <span className="!text-[1rem]">
                            {isDetailsExpanded ? t('reservation_page.vehicles_card.hide_details') : t('reservation_page.vehicles_card.view_details')}
                        </span>
                        </button>


                    <div
                        id={`vehicle-details-${vehicle.id}`}
                        aria-hidden={!isDetailsExpanded}
                        className={`overflow-hidden transition-[max-height,opacity] duration-300 ease-in-out ${
                            isDetailsExpanded ? "max-h-40 opacity-100" : "max-h-0 opacity-0"
                        }`}
                    >
                            <div className="flex flex-col gap-[1.25rem]">
                            <div className="relative flex flex-col gap-[0.3125rem]">
                                <p className="!font-medium text-[#6B6B6B]">
                                {t('reservation_page.vehicles_card.security_deposit')}
                                </p>

                                <div className="relative flex flex-row justify-between">
                                {(["standard", "plus", "premium"] as const).map(
                                    (depositName) => (
                                    <div
                                        key={depositName}
                                        className="relative flex flex-col"
                                    >
                                        <p className="!text-[0.85rem] text-[#6B6B6B]">
                                        {depositName}
                                        </p>

                                        <p className="!text-[1rem] !font-medium">
                                        ${formatPrice(vehicle.security_deposits[depositName], 0)}
                                        </p>
                                    </div>
                                    )
                                )}
                                </div>
                            </div>

                            {vehicle.dailyDistanceLimit > 0 ? (
                                <div className="relative flex flex-col gap-[0.3125rem]">
                                    <p className="!font-medium text-[#6B6B6B]">
                                    {t('reservation_page.vehicles_card.limited_mileage')}
                                    </p>

                                    <div className="relative flex flex-row justify-between">
                                    <div className="flex flex-col">
                                        <p className="!text-[0.85rem] text-[#6B6B6B]">
                                        Daily
                                        </p>
                                        <p className="!text-[1rem] !font-medium">
                                        {vehicle.dailyDistanceLimit} KM
                                        </p>
                                    </div>

                                    <div className="flex flex-col">
                                        <p className="!text-[0.85rem] text-[#6B6B6B]">
                                        Weekly
                                        </p>
                                        <p className="!text-[1rem] !font-medium">
                                        {vehicle.dailyDistanceLimit * 7} KM
                                        </p>
                                    </div>

                                    <div className="flex flex-col">
                                        <p className="!text-[0.85rem] text-[#6B6B6B]">
                                        Monthly
                                        </p>
                                        <p className="!text-[1rem] !font-medium">
                                        {vehicle.dailyDistanceLimit * 30} KM
                                        </p>
                                    </div>
                                    </div>
                                </div>
                                ) : (
                                <div className="relative flex flex-col gap-[0.3125rem]">
                                    <p className="!font-medium text-[#6B6B6B]">
                                    {t('reservation_page.vehicles_card.mileage')}
                                    </p>

                                    <p className="!text-[1rem] !font-medium">
                                    {t('reservation_page.vehicles_card.unlimited_mileage')}
                                    </p>
                                </div>
                                )}

                            </div>

                    </div>
                </div>

                <div className="col-span-2 flex h-full flex-col items-end py-[0.625rem]">
                    <div
                        aria-hidden="true"
                        className={`w-full transition-[flex-grow] duration-300 ease-in-out ${
                            isDetailsExpanded ? "grow-0" : "grow"
                        }`}
                    />

                    <div className="flex flex-col items-end gap-[0.625rem]">
                        <h5 className="!text-right">{t('reservation_page.vehicles_card.total', {amount: `USD ${formatPrice(vehicle.totalPriceWithoutTaxes)}`} )}</h5>
                        <p className="!text-right">{t('reservation_page.vehicles_card.day', {amount: `USD ${formatPrice(vehicle.baseDailyPrice)}`})}</p>
                        <p className="!text-right !text-[0.8125rem] text-[#6B6B6B]">excl. taxes</p>

                        {isUnavailable ? (
                            /* Unavailable for the chosen dates — pricing is
                               still shown, but the vehicle can't be picked. */
                            <div className="flex flex-col items-end gap-[0.25rem] text-right">
                                <p className="!text-[0.875rem] !font-medium text-[#8B0000]">
                                    {t('reservation_update.not_available_title')}
                                </p>
                                <p className="!text-[0.8125rem] text-[#6B6B6B]">
                                    {t('reservation_update.not_available_dates', {
                                        pickUpDate,
                                        returnDate,
                                    })}
                                </p>
                            </div>
                        ) : vehicle.minimumDriverAge <= driverAge ? (
                            <Button variant="primary" type="button" onClick={() => onSelectVehicle(vehicle)}>{t('reservation_page.select_vehicle')}</Button>
                        ) : (
                            <p className="text-[#8B0000] !font-medium">{t('reservation_page.vehicles_card.minimum_age')}: {vehicle.minimumDriverAge}</p>
                        )}
                    </div>

                    <div
                        aria-hidden="true"
                        className={`w-full transition-[flex-grow] duration-300 ease-in-out ${
                            isDetailsExpanded ? "grow-0" : "grow"
                        }`}
                    />
                </div>

            </div>
              );
            })}

        </div>
    );
}
