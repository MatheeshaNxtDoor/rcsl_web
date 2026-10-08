'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect, useMemo } from 'react';
import { useTranslations } from 'next-intl';

import FiltersCard from './FiltersCard';
import VehiclesCategory from './VehiclesCategory';
import VehiclesList from './VehiclesList';
import PlansSection from './PlansSection';
import ExtrasSection from './ExtrasSection';
import SummaryCard from './SummaryCard';

import { CAR_CATEGORY_SIPP_CODES } from './constants';
import type {
  ExtrasCharge,
  Filters,
  RentalPackage,
  SelectedPlanPricing,
  SummaryExtraRow,
  SummaryTaxRow,
  TaxDetail,
  Vehicle,
} from './types';

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

type Step =
  | 'date-selection'
  | 'select-vehicle'
  | 'extras'
  | 'finalize';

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
  const [taxDetails, setTaxDetails] = useState<TaxDetail[]>([]);
  const [packagesLoading, setPackagesLoading] = useState(false);
  const [packagesError, setPackagesError] = useState('');
  const [selectedPackageId, setSelectedPackageId] = useState<number | null>(null);
  const [selectedPlanPricing, setSelectedPlanPricing] =
    useState<SelectedPlanPricing | null>(null);

  // Addons (baby seat, GPS, ...): chargeId -> quantity. 0/absent = not selected
  const [selectedExtras, setSelectedExtras] = useState<Record<number, number>>(
    {}
  );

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
        setTaxDetails(extrasData.taxesDetails ?? []);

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

  /* ------------------------- Rental duration (days) ----------------------- */

  const rentalDays = useMemo(() => {
    if (!pickUpDate || !dropOffDate) return 0;

    const msPerDay = 24 * 60 * 60 * 1000;
    const diff = new Date(dropOffDate).getTime() - new Date(pickUpDate).getTime();

    return Math.max(1, Math.round(diff / msPerDay));
  }, [pickUpDate, dropOffDate]);

  /* ------- Addons: whitelisted charges without a package (plan) record ---- */

  const addonCharges = useMemo(() => {
    const packageIds = new Set(rentalPackages.map((pkg) => pkg.packageId));

    return additionalCharges.filter((charge) => !packageIds.has(charge.id));
  }, [additionalCharges, rentalPackages]);

  // Toggling a card selects it with quantity 1; quantity 0 deselects it
  function handleToggleExtra(chargeId: number) {
    setSelectedExtras((currentExtras) => {
      const nextExtras = { ...currentExtras };

      if (nextExtras[chargeId]) {
        delete nextExtras[chargeId];
      } else {
        nextExtras[chargeId] = 1;
      }

      return nextExtras;
    });
  }

  function handleExtraQuantityChange(chargeId: number, quantity: number) {
    setSelectedExtras((currentExtras) => {
      const nextExtras = { ...currentExtras };

      if (quantity <= 0) {
        delete nextExtras[chargeId];
      } else {
        nextExtras[chargeId] = quantity;
      }

      return nextExtras;
    });
  }

  /* ---------------------- Summary card derived totals --------------------- */

  // Subtotal: vehicle (excl. taxes) + selected plan (excl. taxes)
  const summaryVehicleSubtotal = selectedVehicle?.totalPriceWithoutTaxes ?? 0;
  const summaryPlanSubtotal = selectedPlanPricing
    ? parseFloat(selectedPlanPricing.totalPrice.withoutTaxes.amount)
    : 0;
  const summaryExtrasSubtotal = Object.entries(selectedExtras).reduce(
    (sum, [chargeId, quantity]) => {
      const charge = additionalCharges.find(
        (item) => item.id === Number(chargeId)
      );

      if (!charge) return sum;

      return (
        sum + quantity * parseFloat(charge.totalPrice.withoutTaxes.amount)
      );
    },
    0
  );

  const summarySubtotal =
    summaryVehicleSubtotal + summaryPlanSubtotal + summaryExtrasSubtotal;

  // Tax = (incl. taxes − excl. taxes) of vehicle + selected plan, so the row
  // always reconciles with the prices shown. The label comes from the API.
  const summaryVehicleTax = selectedVehicle
    ? selectedVehicle.totalPrice - selectedVehicle.totalPriceWithoutTaxes
    : 0;
  const summaryPlanTax = selectedPlanPricing
    ? parseFloat(selectedPlanPricing.totalPrice.withTaxes.amount) -
      parseFloat(selectedPlanPricing.totalPrice.withoutTaxes.amount)
    : 0;
  const summaryExtrasTax = Object.entries(selectedExtras).reduce(
    (sum, [chargeId, quantity]) => {
      const charge = additionalCharges.find(
        (item) => item.id === Number(chargeId)
      );

      if (!charge) return sum;

      return (
        sum +
        quantity *
          (parseFloat(charge.totalPrice.withTaxes.amount) -
            parseFloat(charge.totalPrice.withoutTaxes.amount))
      );
    },
    0
  );

  const summaryTaxTotal = summaryVehicleTax + summaryPlanTax + summaryExtrasTax;

  const summaryTaxes: SummaryTaxRow[] =
    summaryTaxTotal > 0
      ? [
          {
            name:
              taxDetails.map((tax) => tax.name).join(' + ') || 'Taxes',
            currency: taxDetails[0]?.totalAmount.currency ?? 'usd',
            amount: summaryTaxTotal,
          },
        ]
      : [];

  const summaryTotalPrice = summarySubtotal + summaryTaxTotal;

  // Selected addons as summary rows ("2x Baby Seat — USD 200.00")
  const summaryExtras: SummaryExtraRow[] = Object.entries(selectedExtras).flatMap(
    ([chargeId, quantity]) => {
      const charge = additionalCharges.find(
        (item) => item.id === Number(chargeId)
      );

      if (!charge) return [];

      return [
        {
          id: charge.id,
          label: charge.label,
          quantity,
          currency: charge.totalPrice.withoutTaxes.currency,
          amount: quantity * parseFloat(charge.totalPrice.withoutTaxes.amount),
        },
      ];
    }
  );

  /* --------------------------------- Render ------------------------------- */

  return (
    <div className="section relative">
      <div className="content-wrapper relative z-10 flex flex-col items-center justify-center">
        {/* ---------------------- STEP: select a vehicle --------------------- */}
        {step == 'select-vehicle' && (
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
        )}

        {/* --------------------- STEP: plans & extras ------------------------ */}
        {step == 'extras' && (
          <div className="grid grid-cols-6 relative gap-[1.5625rem] w-full min-h-[100px]">
            <div className="col-span-4 w-full flex flex-col gap-[1.5625rem]">
              <div className="w-full flex flex-col gap-[0.625rem]">
                <h3>{t('reservation_page.plans_and_extras.title')}</h3>
                <p>{t('reservation_page.plans_and_extras.description')}</p>
              </div>

              <div className="w-full flex flex-col gap-[0.625rem]">
                <h5>{t('reservation_page.plans_and_extras.plans')}</h5>

                <PlansSection
                  packages={rentalPackages}
                  additionalCharges={additionalCharges}
                  loading={packagesLoading}
                  error={packagesError}
                  selectedPackageId={selectedPackageId}
                  securityDeposits={selectedVehicle?.security_deposits}
                  onSelectPackage={setSelectedPackageId}
                />
              </div>

              {!packagesLoading && !packagesError && addonCharges.length > 0 && (
                <div className="w-full flex flex-col gap-[0.625rem]">
                  <h5>{t('reservation_page.plans_and_extras.extras')}</h5>

                  <ExtrasSection
                    addons={addonCharges}
                    selectedExtras={selectedExtras}
                    onToggleExtra={handleToggleExtra}
                    onQuantityChange={handleExtraQuantityChange}
                  />
                </div>
              )}
            </div>

            <SummaryCard
              vehicle={selectedVehicle}
              planPricing={selectedPlanPricing}
              taxes={summaryTaxes}
              totalPrice={summaryTotalPrice}
              rentalDays={rentalDays}
              extras={summaryExtras}
            />
          </div>
        )}
      </div>
    </div>
  );
}
