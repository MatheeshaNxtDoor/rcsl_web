'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect, useMemo } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Car, ShieldCheck, Check } from 'lucide-react';

import FiltersCard from './FiltersCard';
import VehiclesCategory from './VehiclesCategory';
import VehiclesList from './VehiclesList';
import Button from '@/components/common/Button';

import { CAR_CATEGORY_SIPP_CODES } from './constants';
import type { Filters, Vehicle } from './types';

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

type Step =
  | 'date-selection'
  | 'select-vehicle'
  | 'extras'
  | 'finalize';

type LocalizedText = {
  en: string;
  fr: string;
  ru: string;
};

/** A single feature line of a rental package, localized. */
type PackageFeatureItem = {
  id: string;
  name: string;
  description: LocalizedText;
};

/** A rental package (standard / plus / premium) from our DB. */
type RentalPackage = {
  id: string;
  packageKey: string;
  packageId: number; // ID of the matching additional charge in the HQ system
  features: PackageFeatureItem[];
};

type ChargePrice = {
  withTaxes: { currency: string; amount: string };
  withoutTaxes: { currency: string; amount: string };
};

/** An additional charge (plan or addon) returned by /api/extras. */
type ExtrasCharge = {
  id: number;
  label: string;
  selected: boolean;
  basePrice: ChargePrice;
  totalPrice: ChargePrice;
};

/** Pricing snapshot of the currently selected plan, used by the summary card. */
type SelectedPlanPricing = {
  packageKey: string | null;
  totalPrice: ChargePrice;
  basePrice: ChargePrice;
};

/* -------------------------------------------------------------------------- */

const initialFilters: Filters = {
  transmission: [],
  fuelType: [],
  luggage: null,
  carCategory: [],
  minPricePerDay: null,
  maxPricePerDay: null,
  minSeats: null,
  maxSeats: null,
  distanceLimit: 'all',
  minDistanceLimit: null,
  maxDistanceLimit: null,
  airConditioning: false,
};

export default function ReservationFlow() {
  const t = useTranslations('');
  const locale = useLocale() as keyof LocalizedText;

  const router = useRouter();
  const searchParams = useSearchParams();

  /* ------------------------- Step navigation state ------------------------ */

  const [step, setStep] = useState<Step>('select-vehicle');

  /* --------------- Reservation criteria (from the URL query) -------------- */

  const [pickUpLocation, setPickUpLocation] = useState(
    () => searchParams.get('pick_up_location') ?? ''
  );
  const [dropOffLocation, setDropOffLocation] = useState(
    () => searchParams.get('drop_off_location') ?? ''
  );
  const [pickUpDate, setPickUpDate] = useState(
    () => searchParams.get('pick_up_date') ?? ''
  );
  const [dropOffDate, setDropOffDate] = useState(
    () => searchParams.get('drop_off_date') ?? ''
  );
  const [pickUpTime, setPickUpTime] = useState(
    () => searchParams.get('pick_up_time') ?? ''
  );
  const [dropOffTime, setDropOffTime] = useState(
    () => searchParams.get('drop_off_time') ?? ''
  );
  const [driverAge, setDriverAge] = useState(
    () => searchParams.get('driver_age') ?? ''
  );

  // When "same return location" is checked, the form omits drop_off_location
  // from the URL — fall back to the pickup location so the API always gets one.
  const sameReturnLocation =
    searchParams.get('same_return_location') === 'true';
  const effectiveDropOffLocation = sameReturnLocation
    ? pickUpLocation
    : dropOffLocation;

  /* ----------------------- Vehicle selection & filters -------------------- */

  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [filters, setFilters] = useState<Filters>(initialFilters);

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  /* --------------------- Plans & extras (extras step) --------------------- */

  const [rentalPackages, setRentalPackages] = useState<RentalPackage[]>([]);
  const [additionalCharges, setAdditionalCharges] = useState<ExtrasCharge[]>([]);
  const [packagesLoading, setPackagesLoading] = useState(false);
  const [packagesError, setPackagesError] = useState('');
  const [selectedPackageId, setSelectedPackageId] = useState<number | null>(null);
  const [selectedPlanPricing, setSelectedPlanPricing] =
    useState<SelectedPlanPricing | null>(null);

  /* --------- Fetch vehicles whenever the reservation criteria set --------- */

  useEffect(() => {
    async function fetchVehicles() {
      try {
        setLoading(true);
        setError('');

        const response = await fetch('/api/vehicles', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            pick_up_date: pickUpDate,
            drop_off_date: dropOffDate,
            pick_up_time: toHoursAndMinutes(pickUpTime),
            drop_off_time: toHoursAndMinutes(dropOffTime),
            pick_up_location: pickUpLocation,
            drop_off_location: effectiveDropOffLocation,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          console.error('Vehicles API failed:', {
            status: response.status,
            statusText: response.statusText,
            response: data,
          });

          throw new Error(
            data.error ||
              data.message ||
              `Vehicles API returned ${response.status}`
          );
        }

        setVehicles(data.vehicles ?? []);
      } catch (error) {
        console.error(error);
        setError('Could not load vehicles');
      } finally {
        setLoading(false);
      }
    }

    if (
      pickUpLocation &&
      effectiveDropOffLocation &&
      pickUpDate &&
      dropOffDate &&
      pickUpTime &&
      dropOffTime
    ) {
      fetchVehicles();
    }
  }, [
    pickUpLocation,
    effectiveDropOffLocation,
    pickUpDate,
    dropOffDate,
    pickUpTime,
    dropOffTime,
  ]);

  /* ------- Fetch plans & charges when the extras step becomes active ------ */

  useEffect(() => {
    if (step !== 'extras' || !selectedVehicle) return;

    async function fetchPackagesAndExtras() {
      try {
        setPackagesLoading(true);
        setPackagesError('');

        const [packagesResponse, extrasResponse] = await Promise.all([
          fetch('/api/packages'),
          fetch('/api/extras', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              pick_up_date: pickUpDate,
              drop_off_date: dropOffDate,
              pick_up_time: toHoursAndMinutes(pickUpTime),
              drop_off_time: toHoursAndMinutes(dropOffTime),
              pick_up_location: pickUpLocation,
              drop_off_location: effectiveDropOffLocation,
              vehicle_class_id: selectedVehicle!.id,
            }),
          }),
        ]);

        const packagesData = await packagesResponse.json();
        const extrasData = await extrasResponse.json();

        if (!packagesResponse.ok) {
          throw new Error(packagesData.error || 'Packages API failed');
        }

        if (!extrasResponse.ok) {
          throw new Error(extrasData.error || 'Extras API failed');
        }

        const charges: ExtrasCharge[] =
          extrasData.additionalChargesDetails ?? [];

        setRentalPackages(packagesData.packages ?? []);
        setAdditionalCharges(charges);

        // Pre-select the plan HQ marks as selected (Standard), but never
        // override a plan the user already picked.
        setSelectedPackageId((currentPackageId) => {
          if (currentPackageId !== null) return currentPackageId;

          const preSelected = charges.find((charge) => charge.selected);
          return preSelected ? preSelected.id : null;
        });
      } catch (error) {
        console.error(error);
        setPackagesError('Could not load plans');
      } finally {
        setPackagesLoading(false);
      }
    }

    fetchPackagesAndExtras();
  }, [
    step,
    selectedVehicle,
    pickUpLocation,
    effectiveDropOffLocation,
    pickUpDate,
    dropOffDate,
    pickUpTime,
    dropOffTime,
  ]);

  /* -- Keep the selected plan's pricing snapshot in sync with the charges -- */

  useEffect(() => {
    const selectedCharge =
      additionalCharges.find((charge) => charge.id === selectedPackageId) ??
      null;

    const selectedPackage =
      rentalPackages.find((pkg) => pkg.packageId === selectedPackageId) ?? null;

    setSelectedPlanPricing(
      selectedCharge
        ? {
            packageKey: selectedPackage?.packageKey ?? null,
            totalPrice: selectedCharge.totalPrice,
            basePrice: selectedCharge.basePrice,
          }
        : null
    );
  }, [selectedPackageId, additionalCharges, rentalPackages]);

  /* ----------------- Client-side filtering of the vehicles ---------------- */

  const filteredVehicles = useMemo(() => {
    return vehicles.filter((vehicle) => {
      const matchesTransmission =
        filters.transmission.length === 0 ||
        filters.transmission.includes(vehicle.transmission);

      const matchesFuelType =
        filters.fuelType.length === 0 ||
        filters.fuelType.includes(vehicle.fuelType);

      const matchesCarCategory =
        filters.carCategory.length === 0 ||
        filters.carCategory.some((category) =>
          CAR_CATEGORY_SIPP_CODES[category].includes(vehicle.sippCode)
        );

      const matchesAirConditioning =
        !filters.airConditioning || vehicle.airConditioning;

      const matchesLuggage =
        filters.luggage === null || vehicle.luggageCapacity >= filters.luggage;

      const matchesMinPrice =
        filters.minPricePerDay === null ||
        vehicle.baseDailyPrice >= filters.minPricePerDay;

      const matchesMaxPrice =
        filters.maxPricePerDay === null ||
        vehicle.baseDailyPrice <= filters.maxPricePerDay;

      const matchesMinSeats =
        filters.minSeats === null || vehicle.seats >= filters.minSeats;

      const matchesMaxSeats =
        filters.maxSeats === null || vehicle.seats <= filters.maxSeats;

      // Distance limit is only enforced when a period (day/week/month) is
      // picked; the vehicle's daily limit is scaled to that period first.
      const distanceFilterActive =
        filters.distanceLimit === 'per_day' ||
        filters.distanceLimit === 'per_week' ||
        filters.distanceLimit === 'per_month';

      const distancePeriodMultiplier =
        filters.distanceLimit === 'per_week'
          ? 7
          : filters.distanceLimit === 'per_month'
            ? 30
            : 1;

      const vehicleDistanceLimit =
        vehicle.dailyDistanceLimit * distancePeriodMultiplier;

      const matchesMinDistance =
        !distanceFilterActive ||
        filters.minDistanceLimit === null ||
        vehicleDistanceLimit >= filters.minDistanceLimit;

      const matchesMaxDistance =
        !distanceFilterActive ||
        filters.maxDistanceLimit === null ||
        vehicleDistanceLimit <= filters.maxDistanceLimit;

      return (
        matchesTransmission &&
        matchesFuelType &&
        matchesCarCategory &&
        matchesAirConditioning &&
        matchesLuggage &&
        matchesMinPrice &&
        matchesMaxPrice &&
        matchesMinSeats &&
        matchesMaxSeats &&
        matchesMinDistance &&
        matchesMaxDistance
      );
    });
  }, [vehicles, filters]);

  /* -------------------------------- Helpers ------------------------------- */

  // "14:01:00" -> "14:01" (API expects HH:mm)
  function toHoursAndMinutes(time: string) {
    return time.split(':').slice(0, 2).join(':');
  }

  // Adds/removes a value in a multi-value filter (transmission, fuel, category)
  function toggleFilter(
    key: 'transmission' | 'fuelType' | 'carCategory',
    value: string
  ) {
    setFilters((currentFilters) => {
      const selectedValues = currentFilters[key] as string[];

      const alreadySelected = selectedValues.includes(value);

      return {
        ...currentFilters,
        [key]: alreadySelected
          ? selectedValues.filter((item) => item !== value)
          : [...selectedValues, value],
      };
    });
  }

  function updateFilter<K extends keyof Filters>(key: K, value: Filters[K]) {
    setFilters((currentFilters) => ({
      ...currentFilters,
      [key]: value,
    }));
  }

  function resetFilters() {
    setFilters(initialFilters);
  }

  // Stores the picked vehicle and advances to the plans & extras step
  function handleSelectVehicle(vehicle: Vehicle) {
    setSelectedVehicle(vehicle);
    setStep('extras');
  }

  /* ---------------------- Summary card derived totals --------------------- */

  const summaryPlanTotal = selectedPlanPricing
    ? parseFloat(selectedPlanPricing.totalPrice.withTaxes.amount)
    : 0;
  const summaryTotalPrice =
    (selectedVehicle?.totalPrice ?? 0) + summaryPlanTotal;

  /* --------------------------------- Render ------------------------------- */

  return (
    <div className="section relative">
      <div className="content-wrapper relative z-10 flex flex-col items-center justify-center">
        {/* ---------------------- STEP: select a vehicle --------------------- */}
        {step == 'select-vehicle' && (
          <>
            <div className="grid grid-cols-4 relative gap-[0.625rem] w-full">
              <div className="relative col-span-1">
                <FiltersCard
                  filters={filters}
                  onToggleFilter={toggleFilter}
                  onUpdateFilter={updateFilter}
                  onReset={resetFilters}
                />
              </div>

              <div className="relative col-span-3 w-full px-[1.5625rem]">
                <VehiclesCategory
                  filters={filters}
                  onToggleFilter={toggleFilter}
                  onUpdateFilter={updateFilter}
                  onReset={resetFilters}
                />
                <VehiclesList
                  vehicles={filteredVehicles}
                  loading={loading}
                  error={error}
                  onSelectVehicle={handleSelectVehicle}
                  driverAge={Number(driverAge)}
                />
              </div>
            </div>
          </>
        )}

        {/* --------------------- STEP: plans & extras ------------------------ */}
        {step == 'extras' && (
          <>
            <div className="grid grid-cols-6 relative gap-[1.5625rem] w-full min-h-[100px]">
              {/* Plans column */}
              <div className="col-span-4 w-full flex flex-col gap-[1.5625rem]">
                <div className="w-full flex flex-col gap-[0.625rem]">
                  <h3>{t('reservation_page.plans_and_extras.title')}</h3>
                  <p>{t('reservation_page.plans_and_extras.description')}</p>
                </div>

                <div className="w-full flex flex-col gap-[0.625rem]">
                  <h5>{t('reservation_page.plans_and_extras.plans')}</h5>

                  {packagesLoading && (
                    <div className="relative h-[45.25rem] flex flex-col items-center justify-center gap-[0.625rem]">
                      <div className="relative max-w-[40rem] flex flex-col items-center justify-center gap-[0.625rem]">
                        <h2>{t('reservation_page.plans_loading.title')}</h2>
                        <p className="text-center">
                          {t('reservation_page.plans_loading.description')}
                        </p>
                      </div>
                    </div>
                  )}

                  {packagesError && (
                    <div className="relative h-[45.25rem] flex flex-col items-center justify-center gap-[0.625rem]">
                      <div className="relative max-w-[40rem] flex flex-col items-center justify-center gap-[0.625rem]">
                        <h2>{t('reservation_page.plans_error.title')}</h2>
                        <p className="text-center">
                          {t('reservation_page.plans_error.description')}
                        </p>
                      </div>
                    </div>
                  )}

                  {!packagesLoading && !packagesError && (
                    <div className="grid grid-cols-3 relative w-full min-h-[100px] gap-[1.5625rem]">
                      {rentalPackages.map((pkg) => {
                        const isSelected = selectedPackageId === pkg.packageId;
                        const charge = additionalCharges.find(
                          (item) => item.id === pkg.packageId
                        );
                        const securityDeposit =
                          selectedVehicle?.security_deposits?.[pkg.packageKey];

                        return (
                          <div
                            key={pkg.id}
                            onClick={() => setSelectedPackageId(pkg.packageId)}
                            className={`w-full rounded-[0.625rem] border p-[1.5rem] flex flex-col gap-[1.25rem] cursor-pointer transition-all hover:border-[#761B6F]/60 ${
                              isSelected
                                ? 'border-[#761B6F] ring-1 ring-[#761B6F]'
                                : 'border-[#D9D9D9]'
                            }`}
                          >
                            {/* Plan name, with the tag pinned to the far right */}
                            <div className="flex items-center justify-between gap-[0.625rem]">
                              <p className="!text-[1.125rem] !font-semibold">
                                {t(
                                  `reservation_page.plans_and_extras.plan_names.${pkg.packageKey}`
                                )}
                              </p>

                              {isSelected && (
                                <span className="w-fit shrink-0 rounded-full bg-[#F4E8F3] px-[0.625rem] py-[0.1875rem] !text-[0.6875rem] !font-semibold uppercase tracking-[0.05em] text-[#761B6F]">
                                  {t(
                                    'reservation_page.plans_and_extras.selected'
                                  )}
                                </span>
                              )}
                            </div>

                            {/* Total price: incl. taxes, then excl. taxes */}
                            {charge && (
                              <div className="flex flex-col gap-[0.1875rem]">
                                <p className="!text-[1.5rem] !font-bold leading-tight">
                                  <span className="uppercase">
                                    {charge.totalPrice.withTaxes.currency}
                                  </span>{' '}
                                  {charge.totalPrice.withTaxes.amount}
                                </p>
                                <p className="!text-[0.8125rem] text-[#6B6B6B]">
                                  <span className="uppercase">
                                    {charge.totalPrice.withoutTaxes.currency}
                                  </span>{' '}
                                  {charge.totalPrice.withoutTaxes.amount} excl.
                                  taxes
                                </p>
                              </div>
                            )}

                            <div className="border-t border-[#EBEBEB]" />

                            {/* Localized feature list with check icons */}
                            <ul className="flex flex-col gap-[0.625rem]">
                              {pkg.features.map((feature) => (
                                <li
                                  key={feature.id}
                                  className="flex items-start gap-[0.625rem]"
                                >
                                  <Check
                                    size={16}
                                    strokeWidth={2.5}
                                    className="mt-[0.1875rem] shrink-0 text-[#761B6F]"
                                  />
                                  <span className="text-[0.95rem] text-[#666]">
                                    {feature.description[locale] ??
                                      feature.description.en}
                                  </span>
                                </li>
                              ))}
                            </ul>

                            {/* Security deposit as a quiet label/value row */}
                            {securityDeposit !== undefined && (
                              <div className="flex items-center justify-between gap-[0.625rem]">
                                <p className="!text-[0.85rem] text-[#6B6B6B]">
                                  {t(
                                    'reservation_page.vehicles_card.security_deposit'
                                  )}
                                </p>
                                <p className="!text-[0.95rem] !font-medium">
                                  USD {securityDeposit}
                                </p>
                              </div>
                            )}

                            {/* Per-day base price, pinned to the card bottom */}
                            {charge && (
                              <div className="mt-auto flex flex-col gap-[0.1875rem] border-t border-[#EBEBEB] pt-[1.25rem]">
                                <p className="!font-medium">
                                  <span className="uppercase">
                                    {charge.basePrice.withTaxes.currency}
                                  </span>{' '}
                                  {charge.basePrice.withTaxes.amount} /{' '}
                                  {t('reservation_page.day')}
                                </p>
                                <p className="!text-[0.8125rem] text-[#6B6B6B]">
                                  <span className="uppercase">
                                    {charge.basePrice.withoutTaxes.currency}
                                  </span>{' '}
                                  {charge.basePrice.withoutTaxes.amount} /{' '}
                                  {t('reservation_page.day')} excl. taxes
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Summary card column */}
              <div className="col-span-2">
                <div className="flex w-full flex-col gap-[1.25rem] rounded-[0.625rem] border border-[#D9D9D9] p-[1.25rem]">
                  <h4>{t('reservation_page.summary')}</h4>

                  {/* Vehicle row */}
                  {selectedVehicle && (
                    <div className="flex items-center justify-between gap-[0.625rem]">
                      <div className="flex items-center gap-[0.625rem]">
                        <Car
                          size={20}
                          strokeWidth={1.5}
                          className="shrink-0 text-[#761B6F]"
                        />
                        <p>{selectedVehicle.name}</p>
                      </div>
                      <p>USD {selectedVehicle.totalPrice.toFixed(2)}</p>
                    </div>
                  )}

                  {/* Selected plan row */}
                  {selectedPlanPricing?.packageKey && (
                    <div className="flex items-center justify-between gap-[0.625rem]">
                      <div className="flex items-center gap-[0.625rem]">
                        <ShieldCheck
                          size={20}
                          strokeWidth={1.5}
                          className="shrink-0 text-[#761B6F]"
                        />
                        <p>
                          {t(
                            `reservation_page.plans_and_extras.plan_names.${selectedPlanPricing.packageKey}`
                          )}
                        </p>
                      </div>
                      <p>
                        <span className="uppercase">
                          {selectedPlanPricing.totalPrice.withTaxes.currency}
                        </span>{' '}
                        {selectedPlanPricing.totalPrice.withTaxes.amount}
                      </p>
                    </div>
                  )}

                  <div className="border-t border-[#D9D9D9]" />

                  {/* Grand total: vehicle + plan */}
                  <div className="flex items-center justify-between gap-[0.625rem]">
                    <p className="!font-semibold">
                      {t('reservation_page.total')}
                    </p>
                    <p className="!font-semibold">
                      USD {summaryTotalPrice.toFixed(2)}
                    </p>
                  </div>

                  <Button variant="primary" type="button" className="w-full">
                    {t('reservation_page.continue_to_review')}
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
