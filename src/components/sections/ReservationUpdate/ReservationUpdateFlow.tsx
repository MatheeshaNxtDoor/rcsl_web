'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect, useMemo, useRef } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowUpDown, SlidersHorizontal, X } from 'lucide-react';
import { createPortal } from 'react-dom';

import FiltersCard from './FiltersCard';
import VehiclesCategory from '../Reservation/VehiclesCategory';
import PlansSection from '../Reservation/PlansSection';
import ExtrasSection from '../Reservation/ExtrasSectionNew';
import ModificationEngine from './ModificationForm';
import StepsWidget from './StepsWidgetNew';
import VehiclesList from './VehiclesList';
import SummaryCard from './SummaryCard';
import LoadingOverlay from '@/components/common/LoadingOverlay';
import type { FleetLocation } from '@/lib/hq-api/location-fetcher';
import type {
  ExtrasCharge,
  Filters,
  RentalPackage,
  SelectedPlanPricing,
  SummaryExtraRow,
  SummaryTaxRow,
  TaxDetail,
  UpdateStep,
  UpdateVehicle,
} from './types';

/* -------------------------------------------------------------------------- */

const initialFilters: Filters = {
  transmission: [],
  fuelType: [],
  luggage: null,
  carCategory: [],
  priceFilterType: 'per_day',
  minPricePerDay: null,
  maxPricePerDay: null,
  minPricePerTrip: null,
  maxPricePerTrip: null,
  minSeats: null,
  maxSeats: null,
  distanceLimit: 'all',
  minDistanceLimit: null,
  maxDistanceLimit: null,
  airConditioning: false,
};

// HQ additional-charge category for rental plans (Standard / Plus /
// Premium) — the charge label doubles as the plan key.
const RENTAL_PACKAGE_CATEGORY_ID = 5;

// "14:01:00" -> "14:01" (API expects HH:mm)
function toHoursAndMinutes(time: string) {
  return time.split(':').slice(0, 2).join(':');
}

type ReservationUpdateFlowProps = {
  bookingId: string;
};

export default function ReservationUpdateFlow({ bookingId }: ReservationUpdateFlowProps) {
  const t = useTranslations('');
  const locale = useLocale();

  const router = useRouter();
  const searchParams = useSearchParams();

  /* ------------------------- Step navigation state ------------------------ */

  const [step, setStep] = useState<UpdateStep>('date-selection');

  /* ------------------- Auto-scroll to top on step change ------------------ */

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  // ?start=extras — land directly on the extras step with the booked
  // vehicle pre-selected. One-shot: later criteria changes must not
  // re-trigger the jump even though the param stays on the URL.
  const directExtrasEntry = searchParams.get('start') === 'extras';
  const directExtrasApplied = useRef(false);

  /* --------------------------- Booking (source) --------------------------- */

  const [loadingBooking, setLoadingBooking] = useState(true);
  const [bookingNumber, setBookingNumber] = useState<string | null>(null);
  const [currentVehicleClassId, setCurrentVehicleClassId] = useState<
    number | null
  >(null);

  // The booking's original rental dates — the current vehicle stays
  // selectable when the selected dates still match these.
  const [bookedPickUpDate, setBookedPickUpDate] = useState('');
  const [bookedReturnDate, setBookedReturnDate] = useState('');
  const [limitedMileage, setLimitedMileage] = useState(
    searchParams.get('limited_mileage') === 'true'
  );

  // Current selections on the booking — used once to prefill the extras
  // step the first time it loads.
  const currentPlanIdRef = useRef<number | null>(null);
  const currentExtrasRef = useRef<Record<number, number>>({});
  const extrasPrefillApplied = useRef(false);

  /* --------------- Reservation criteria (booking or URL query) ------------ */

  const [pickUpLocation, setPickUpLocation] = useState('');
  const [dropOffLocation, setDropOffLocation] = useState('');
  const [pickUpDate, setPickUpDate] = useState('');
  const [dropOffDate, setDropOffDate] = useState('');
  const [pickUpTime, setPickUpTime] = useState('');
  const [dropOffTime, setDropOffTime] = useState('');
  const [driverAge, setDriverAge] = useState('21');

  // All fleet locations (fetched once) so location ids can be shown as names
  const [locations, setLocations] = useState<FleetLocation[]>([]);

  // When "same return location" is checked, the form omits drop_off_location
  // from the URL — fall back to the pickup location so the API always gets one.
  const sameReturnLocation =
    searchParams.get('same_return_location') === 'true';
  const effectiveDropOffLocation = sameReturnLocation
    ? pickUpLocation
    : dropOffLocation;



  /* ------------------- Fetch fleet locations (once, on mount) ------------- */

  useEffect(() => {
    async function fetchLocations() {
      try {
        const response = await fetch('/api/locations');
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Locations API failed');
        }

        setLocations(data.locations ?? []);
      } catch (error) {
        console.error(error);
      }
    }

    fetchLocations();
  }, []);

  /* ---------------- Load the booking and prefill its criteria ------------ */

  useEffect(() => {
    let cancelled = false;

    async function loadBooking() {
      try {
        const response = await fetch(`/api/bookings/${bookingId}`);
        const data = await response.json();

        if (cancelled) return;

        if (!response.ok) {
          throw new Error(data.error || 'Booking API failed');
        }

        const booking = data.booking;
        const cart = data.cart;

        setBookingNumber(booking?.bookingNumber ?? null);
        setCurrentVehicleClassId(
          cart?.vehicleClassId != null ? Number(cart.vehicleClassId) : null
        );
        setBookedPickUpDate(String(cart?.pickUpDate ?? ''));
        setBookedReturnDate(String(cart?.returnDate ?? ''));
        setLimitedMileage(Boolean(cart?.limitedMileage));

        // Current plan (category 5) and the rest of the booked charges.
        const charges: { id: number; quantity: number; categoryId: number | null }[] =
          booking?.additionalCharges ?? [];

        const currentPlan = charges.find(
          (charge) => charge.categoryId === RENTAL_PACKAGE_CATEGORY_ID
        );

        currentPlanIdRef.current = currentPlan ? currentPlan.id : null;

        const currentExtras: Record<number, number> = {};

        for (const charge of charges) {
          if (charge.categoryId !== RENTAL_PACKAGE_CATEGORY_ID) {
            currentExtras[charge.id] = charge.quantity;
          }
        }

        currentExtrasRef.current = currentExtras;

        // Prefill the dates step with the booked values.
        setPickUpLocation(String(cart?.pickUpLocation ?? ''));
        setDropOffLocation(String(cart?.returnLocation ?? ''));
        setPickUpDate(String(cart?.pickUpDate ?? ''));
        setDropOffDate(String(cart?.returnDate ?? ''));
        setPickUpTime(toHoursAndMinutes(String(cart?.pickUpTime ?? '')));
        setDropOffTime(toHoursAndMinutes(String(cart?.returnTime ?? '')));
      } catch (error) {
        console.error('Could not load the booking:', error);
      } finally {
        if (!cancelled) setLoadingBooking(false);
      }
    }

    loadBooking();

    return () => {
      cancelled = true;
    };
  }, [bookingId]);

  /* --- Apply criteria from the URL when the dates form re-submits --------- */

  const hasUrlCriteria = Boolean(
    searchParams.get('pick_up_location') &&
    (searchParams.get('same_return_location') === 'true'
      ? searchParams.get('pick_up_location')
      : searchParams.get('drop_off_location')) &&
    searchParams.get('pick_up_time') &&
    searchParams.get('drop_off_time')
  );

  // Only criteria params reset the flow — other params must not.
  const criteriaSignature = [
    searchParams.get('pick_up_location') ?? '',
    searchParams.get('drop_off_location') ?? '',
    searchParams.get('same_return_location') ?? '',
    searchParams.get('pick_up_date') ?? '',
    searchParams.get('drop_off_date') ?? '',
    searchParams.get('pick_up_time') ?? '',
    searchParams.get('drop_off_time') ?? '',
    searchParams.get('driver_age') ?? '',
  ].join('|');

  useEffect(() => {
    if (!hasUrlCriteria) return;

    setPickUpLocation(searchParams.get('pick_up_location') ?? '');
    setDropOffLocation(searchParams.get('drop_off_location') ?? '');
    setPickUpDate(searchParams.get('pick_up_date') ?? '');
    setDropOffDate(searchParams.get('drop_off_date') ?? '');
    setPickUpTime(searchParams.get('pick_up_time') ?? '');
    setDropOffTime(searchParams.get('drop_off_time') ?? '');
    setDriverAge(searchParams.get('driver_age') ?? '21');

    // New criteria invalidate everything chosen downstream
    setSelectedVehicle(null);
    setSelectedPackageId(null);
    setSelectedPlanPricing(null);
    setSelectedExtras({});
    setStep('select-vehicle');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [criteriaSignature]);

  /* ----------------------- Vehicle selection & filters -------------------- */

  const [selectedVehicle, setSelectedVehicle] =
    useState<UpdateVehicle | null>(null);
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [sortBy, setSortBy] = useState<'recommended' | 'price-asc' | 'price-desc'>('price-asc');
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [isClosingMobileFilters, setIsClosingMobileFilters] = useState(false);

  const closeMobileFilters = () => {
    setIsClosingMobileFilters(true);
    setTimeout(() => {
      setIsMobileFiltersOpen(false);
      setIsClosingMobileFilters(false);
    }, 240);
  };
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isMobileFiltersOpen || isClosingMobileFilters) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileFiltersOpen, isClosingMobileFilters]);

  const [vehicles, setVehicles] = useState<UpdateVehicle[]>([]);
  const [loading, setLoading] = useState(false);
  // True once the first vehicle list fetch has completed (success or
  // error) — the direct extras entry waits on it.
  const [vehiclesLoaded, setVehiclesLoaded] = useState(false);
  const [error, setError] = useState('');

  /* --------------------- Plans & extras (extras step) --------------------- */

  const [rentalPackages, setRentalPackages] = useState<RentalPackage[]>([]);
  const [additionalCharges, setAdditionalCharges] = useState<ExtrasCharge[]>(
    []
  );
  const [taxDetails, setTaxDetails] = useState<TaxDetail[]>([]);
  const [packagesLoading, setPackagesLoading] = useState(false);
  const [packagesError, setPackagesError] = useState('');
  const [selectedPackageId, setSelectedPackageId] = useState<number | null>(
    null
  );
  const [selectedPlanPricing, setSelectedPlanPricing] =
    useState<SelectedPlanPricing | null>(null);

  // Addons (baby seat, GPS, ...): chargeId -> quantity. 0/absent = not selected
  const [selectedExtras, setSelectedExtras] = useState<Record<number, number>>(
    {}
  );

  /* ----------------------------- Modification ----------------------------- */

  const [modificationSubmitting, setModificationSubmitting] =
    useState(false);
  const [modificationError, setModificationError] = useState('');
  const [modificationSuccess, setModificationSuccess] = useState(false);

  /* ------- Fetch the vehicle list whenever the select-vehicle step shows -- */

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
            booking_id: bookingId,
            pick_up_date: pickUpDate,
            drop_off_date: dropOffDate,
            pick_up_time: toHoursAndMinutes(pickUpTime),
            drop_off_time: toHoursAndMinutes(dropOffTime),
            pick_up_location: pickUpLocation,
            drop_off_location: effectiveDropOffLocation,
            ...(limitedMileage ? { limited_mileage: true } : {}),
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || `Vehicles API returned ${response.status}`
          );
        }

        setVehicles(data.vehicles ?? []);
      } catch (fetchError) {
        console.error(fetchError);
        setError('Could not load vehicles');
      } finally {
        setLoading(false);
        setVehiclesLoaded(true);
      }
    }

    const awaitingDirectEntry =
      directExtrasEntry && !directExtrasApplied.current;

    if (
      (step === 'select-vehicle' || awaitingDirectEntry) &&
      pickUpLocation &&
      effectiveDropOffLocation &&
      pickUpDate &&
      dropOffDate &&
      pickUpTime &&
      dropOffTime
    ) {
      fetchVehicles();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    step,
    pickUpLocation,
    effectiveDropOffLocation,
    pickUpDate,
    dropOffDate,
    pickUpTime,
    dropOffTime,
    limitedMileage,
  ]);

  /* -------- ?start=extras: land directly on the extras step --------------- */

  useEffect(() => {
    if (!directExtrasEntry || directExtrasApplied.current) return;

    // Wait for the booking and its booked vehicle class.
    if (loadingBooking || currentVehicleClassId === null) return;

    // Wait for the vehicle list fetch to finish.
    if (!vehiclesLoaded) return;

    directExtrasApplied.current = true;

    // Fetch failed or returned nothing — stay on the regular flow
    // starting at the dates step.
    if (error || vehicles.length === 0) return;

    const bookedVehicle = vehicles.find(
      (vehicle) => vehicle.id === currentVehicleClassId
    );

    // Booked vehicle missing from the list — same graceful fallback.
    if (!bookedVehicle) return;

    setSelectedVehicle(bookedVehicle);
    setStep('extras');
  }, [
    directExtrasEntry,
    loadingBooking,
    currentVehicleClassId,
    vehiclesLoaded,
    vehicles,
    error,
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
              ...(limitedMileage ? { limited_mileage: true } : {}),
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

        // Plan charge ids are managed by the plans section.
        const planChargeIds = new Set(
          (packagesData.packages ?? []).map(
            (pkg: { packageId: number }) => pkg.packageId
          )
        );

        // Prefill the extras the booking already has on the first extras
        // load. The decision is made OUTSIDE the state updater so the
        // updater stays pure — React may invoke it more than once, and a
        // flag flipped inside it would skip the prefill on the second
        // invocation.
        const shouldPrefillExtras = !extrasPrefillApplied.current;
        extrasPrefillApplied.current = true;

        setSelectedExtras((currentExtras) => {
          // Base: the booked extras on the first load, the current
          // selection on every later load.
          let nextExtras = shouldPrefillExtras
            ? { ...currentExtrasRef.current }
            : currentExtras;

          // Mandatory addons are always selected and can't be removed.
          for (const charge of charges) {
            if (
              charge.mandatory &&
              !planChargeIds.has(charge.id) &&
              !nextExtras[charge.id]
            ) {
              if (nextExtras === currentExtras) {
                nextExtras = { ...currentExtras };
              }

              nextExtras[charge.id] = 1;
            }
          }

          return nextExtras;
        });

        // Keep the booked plan when it still exists; otherwise take the
        // plan HQ marks as selected. Never override the user's own pick.
        setSelectedPackageId((currentPackageId) => {
          if (currentPackageId !== null) return currentPackageId;

          const bookedPlanId = currentPlanIdRef.current;

          if (
            bookedPlanId !== null &&
            charges.some((charge) => charge.id === bookedPlanId)
          ) {
            return bookedPlanId;
          }

          const preSelected = charges.find((charge) => charge.selected);
          return preSelected ? preSelected.id : null;
        });
      } catch (fetchError) {
        console.error(fetchError);
        setPackagesError('Could not load plans');
      } finally {
        setPackagesLoading(false);
      }
    }

    fetchPackagesAndExtras();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    step,
    selectedVehicle,
    pickUpLocation,
    effectiveDropOffLocation,
    pickUpDate,
    dropOffDate,
    pickUpTime,
    dropOffTime,
    limitedMileage,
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

  const hasSelectedFilters = useMemo(() => {
    return (
      filters.transmission.length > 0 ||
      filters.fuelType.length > 0 ||
      filters.carCategory.length > 0 ||
      filters.luggage !== null ||
      filters.minPricePerDay !== null ||
      filters.maxPricePerDay !== null ||
      filters.minPricePerTrip !== null ||
      filters.maxPricePerTrip !== null ||
      filters.minSeats !== null ||
      filters.maxSeats !== null ||
      filters.distanceLimit !== 'all' ||
      filters.minDistanceLimit !== null ||
      filters.maxDistanceLimit !== null ||
      Boolean(filters.airConditioning)
    );
  }, [filters]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    count += filters.transmission.length;
    count += filters.fuelType.length;
    count += filters.carCategory.length;
    if (filters.luggage !== null) count++;
    if (
      filters.minPricePerDay !== null ||
      filters.maxPricePerDay !== null ||
      filters.minPricePerTrip !== null ||
      filters.maxPricePerTrip !== null
    ) {
      count++;
    }
    if (filters.minSeats !== null || filters.maxSeats !== null) count++;
    if (filters.distanceLimit !== 'all') count++;
    if (Boolean(filters.airConditioning)) count++;
    return count;
  }, [filters]);

  const availableVehicles = useMemo(() => {
    return vehicles.filter(
      (v) => (v.quantity ?? 1) > 0 || v.id === currentVehicleClassId
    );
  }, [vehicles, currentVehicleClassId]);

  const filteredVehicles = useMemo(() => {
    const list = availableVehicles.filter((vehicle) => {
      const matchesTransmission =
        filters.transmission.length === 0 ||
        filters.transmission.includes(vehicle.transmission);

      const matchesFuelType =
        filters.fuelType.length === 0 ||
        filters.fuelType.includes(vehicle.fuelType);

      const matchesCarCategory =
        filters.carCategory.length === 0 ||
        (Boolean(vehicle.category) &&
          filters.carCategory.includes(vehicle.category as any));

      const matchesAirConditioning =
        !filters.airConditioning || vehicle.airConditioning;

      const matchesLuggage =
        filters.luggage === null || vehicle.luggageCapacity >= filters.luggage;

      const priceType = filters.priceFilterType ?? 'per_day';
      const isPerTrip = priceType === 'per_trip';
      const vehiclePrice = isPerTrip
        ? (vehicle.totalPriceWithoutTaxes && vehicle.totalPriceWithoutTaxes > 0
            ? vehicle.totalPriceWithoutTaxes
            : vehicle.baseDailyPrice)
        : vehicle.baseDailyPrice;
      const minPrice = isPerTrip ? filters.minPricePerTrip : filters.minPricePerDay;
      const maxPrice = isPerTrip ? filters.maxPricePerTrip : filters.maxPricePerDay;

      const matchesMinPrice =
        minPrice === null ||
        minPrice === undefined ||
        vehiclePrice >= minPrice;

      const matchesMaxPrice =
        maxPrice === null ||
        maxPrice === undefined ||
        vehiclePrice <= maxPrice;

      const matchesMinSeats =
        filters.minSeats === null || vehicle.seats >= filters.minSeats;

      const matchesMaxSeats =
        filters.maxSeats === null || vehicle.seats <= filters.maxSeats;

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

    return [...list].sort((a, b) => {
      if (sortBy === 'recommended') {
        const recA = a.recommended ? 1 : 0;
        const recB = b.recommended ? 1 : 0;
        if (recA !== recB) {
          return recB - recA;
        }
        const priceA = a.totalPriceWithoutTaxes ?? a.baseDailyPrice ?? 0;
        const priceB = b.totalPriceWithoutTaxes ?? b.baseDailyPrice ?? 0;
        return priceA - priceB;
      }
      const priceA = a.totalPriceWithoutTaxes ?? a.baseDailyPrice ?? 0;
      const priceB = b.totalPriceWithoutTaxes ?? b.baseDailyPrice ?? 0;
      return sortBy === 'price-desc' ? priceB - priceA : priceA - priceB;
    });
  }, [availableVehicles, filters, sortBy]);

  /* -------------------------------- Helpers ------------------------------- */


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
  function handleSelectVehicle(vehicle: UpdateVehicle) {
    if (vehicle.notAvailable) return;
    setSelectedVehicle(vehicle);
    setStep('extras');
  }

  // Steps widget: navigates back to an earlier step (selections are kept)
  function handleNavigateToStep(nextStep: UpdateStep) {
    setStep(nextStep);
  }

  // Summary card: submit the modification to HQ
  async function handleModifyBooking() {
    if (!selectedVehicle || modificationSubmitting) return;

    setModificationError('');
    setModificationSubmitting(true);

    try {
      const response = await fetch(
        `/api/booking/modification/${bookingId}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            pick_up_date: pickUpDate,
            pick_up_time: toHoursAndMinutes(pickUpTime),
            return_date: dropOffDate,
            return_time: toHoursAndMinutes(dropOffTime),
            pick_up_location: pickUpLocation,
            drop_off_location: effectiveDropOffLocation,
            vehicle_class_id: selectedVehicle.id,
            plan_id: selectedPackageId,
            additional_charges: Object.entries(selectedExtras).map(
              ([chargeId, quantity]) => ({
                id: Number(chargeId),
                quantity,
              })
            ),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Booking modification failed');
      }

      setModificationSuccess(true);
    } catch (modifyError) {
      console.error('Modify booking failed:', modifyError);
      setModificationError(t('reservation_update.modify_failed'));
    } finally {
      setModificationSubmitting(false);
    }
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

  // Toggling a card selects it with quantity 1; quantity 0 deselects it.
  // Mandatory addons stay selected.
  function handleToggleExtra(chargeId: number) {
    const charge = additionalCharges.find((item) => item.id === chargeId);

    if (charge?.mandatory && selectedExtras[chargeId]) return;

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
    const charge = additionalCharges.find((item) => item.id === chargeId);

    // Mandatory addons can't drop below one
    if (charge?.mandatory && quantity < 1) return;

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
          amount: quantity * parseFloat(charge.totalPrice.withTaxes.amount),
        },
      ];
    }
  );

  /* --------------------- Steps widget derived values ---------------------- */

  const pickUpLocationDetails =
    locations.find((location) => location.id === pickUpLocation) ?? null;
  const dropOffLocationDetails =
    locations.find((location) => location.id === effectiveDropOffLocation) ??
    null;

  // "2026-10-15 14:01" style labels for the location & dates card
  const pickUpDateTime =
    pickUpDate && pickUpTime
      ? `${pickUpDate} ${toHoursAndMinutes(pickUpTime)}`
      : '';
  const dropOffDateTime =
    dropOffDate && dropOffTime
      ? `${dropOffDate} ${toHoursAndMinutes(dropOffTime)}`
      : '';

  const selectedExtrasQuantity = Object.values(selectedExtras).reduce(
    (sum, quantity) => sum + quantity,
    0
  );

  // Incl.-taxes figures so the widget cards visibly sum to the total
  const vehicleTotalInclTaxes = selectedVehicle?.totalPrice ?? null;

  const planTotalInclTaxes = selectedPlanPricing
    ? parseFloat(selectedPlanPricing.totalPrice.withTaxes.amount)
    : null;

  const extrasTotalInclTaxes = Object.entries(selectedExtras).reduce(
    (sum, [chargeId, quantity]) => {
      const charge = additionalCharges.find(
        (item) => item.id === Number(chargeId)
      );

      if (!charge) return sum;

      return sum + quantity * parseFloat(charge.totalPrice.withTaxes.amount);
    },
    0
  );

  /* --------------------- Success modal lifecycle -------------------------- */

  useEffect(() => {
    if (!modificationSuccess) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setModificationSuccess(false);
    }

    document.addEventListener('keydown', handleEscape);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = previousOverflow;
    };
  }, [modificationSuccess]);

  /* --------------------------------- Render ------------------------------- */

  return (
    <div className="section relative">
      <div className="content-wrapper relative z-10 flex flex-col items-center justify-center gap-[1.5652rem] !pt-[5rem]">
        {/* Modification heading */}
        <div className="w-full flex flex-col gap-[0.3125rem]">
          <h3>
            {t('reservation_update.heading', {
              bookingNumber: bookingNumber ?? '',
            })}
          </h3>
        </div>

        <div className="w-full relative flex min-w-0 max-w-full">
          <StepsWidget
            currentStep={step}
            pickUpLocationName={pickUpLocationDetails?.name ?? null}
            dropOffLocationName={dropOffLocationDetails?.name ?? null}
            pickUpDateTime={pickUpDateTime}
            dropOffDateTime={dropOffDateTime}
            vehicleName={selectedVehicle?.name ?? null}
            vehicleTotalPrice={vehicleTotalInclTaxes}
            selectedPackageKey={selectedPlanPricing?.packageKey ?? null}
            planTotalPrice={planTotalInclTaxes}
            extrasQuantity={selectedExtrasQuantity}
            extrasTotalPrice={extrasTotalInclTaxes}
            grandTotalPrice={summaryTotalPrice}
            onNavigate={handleNavigateToStep}
          />
        </div>

        {/* ----------------- STEP: rental location and dates ----------------- */}
        {/* Rendered only after the booking has loaded so the form mounts
            with the booked values as initial state. */}
        {step == 'date-selection' && !loadingBooking && (
          <div className="w-full flex justify-center">
            <ModificationEngine
              bookingId={bookingId}
              locations={locations}
              initialValues={{
                pickupLocation: pickUpLocation,
                dropoffLocation: dropOffLocation,
                sameReturnLocation:
                  dropOffLocation === '' ||
                  dropOffLocation === pickUpLocation,
                pickupDate: pickUpDate,
                dropoffDate: dropOffDate,
                pickupTime: toHoursAndMinutes(pickUpTime),
                dropoffTime: toHoursAndMinutes(dropOffTime),
                age: driverAge || undefined,
                country:
                  searchParams.get('driver_live_in_country') || undefined,
                limitedMileage,
              }}
            />
          </div>
        )}

        {/* ---------------------- STEP: select a vehicle --------------------- */}
        {step == 'select-vehicle' && (
          <div className="flex flex-col lg:grid lg:grid-cols-4 relative gap-[1.5625rem] w-full">
            {/* Desktop Filters Sidebar */}
            <div className="hidden lg:block relative col-span-1">
              <FiltersCard
                filters={filters}
                vehicles={availableVehicles}
                onToggleFilter={toggleFilter}
                onUpdateFilter={updateFilter}
                onReset={resetFilters}
              />
            </div>

            {/* Mobile Filters Drawer Modal (Portaled to document.body to escape parent stacking context) */}
            {mounted && (isMobileFiltersOpen || isClosingMobileFilters) && createPortal(
              <div className="fixed inset-0 z-[999999] flex lg:hidden">
                {/* Backdrop */}
                <div
                  className={`fixed inset-0 bg-black/50 ${
                    isClosingMobileFilters ? 'animate-fade-out-overlay' : 'animate-fade-in-overlay'
                  }`}
                  onClick={closeMobileFilters}
                />

                {/* Drawer Content */}
                <div
                  className={`relative ml-auto flex h-full w-full max-w-sm flex-col bg-white shadow-2xl z-[1000000] ${
                    isClosingMobileFilters ? 'animate-drawer-slide-out' : 'animate-drawer-slide-in'
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-[#D9D9D9] px-4 py-3 bg-white">
                    <div className="flex items-center gap-2">
                      <SlidersHorizontal size={18} className="text-[#601B59]" />
                      <h4 className="text-base font-semibold text-black">
                        {locale === 'fr' ? 'Filtres' : locale === 'ru' ? 'Фильтры' : locale === 'de' ? 'Filter' : locale === 'tr' ? 'Filtreler' : locale === 'zh' ? '筛选' : locale === 'hi' ? 'फ़िल्टर' : locale === 'ja' ? 'フィルター' : locale === 'it' ? 'Filtri' : locale === 'pl' ? 'Filtry' : 'Filters'}
                      </h4>
                      {activeFiltersCount > 0 && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#601B59] text-[0.6875rem] font-bold text-white">
                          {activeFiltersCount}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={closeMobileFilters}
                      className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 cursor-pointer"
                      aria-label="Close filters"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-4">
                    <FiltersCard
                      filters={filters}
                      vehicles={availableVehicles}
                      onToggleFilter={toggleFilter}
                      onUpdateFilter={updateFilter}
                      onReset={resetFilters}
                    />
                  </div>

                  <div className="border-t border-[#D9D9D9] p-4 bg-white">
                    <button
                      type="button"
                      onClick={closeMobileFilters}
                      className="w-full bg-[#601B59] hover:bg-[#761B6F] text-white py-2.5 px-4 rounded-[0.5rem] font-medium transition-colors cursor-pointer"
                    >
                      {locale === 'fr'
                        ? `Afficher ${filteredVehicles.length} véhicules`
                        : locale === 'ru'
                          ? `Показать ${filteredVehicles.length} автомобилей`
                          : locale === 'de'
                            ? `Zeige ${filteredVehicles.length} Fahrzeuge`
                            : locale === 'tr'
                              ? `${filteredVehicles.length} araç göster`
                              : locale === 'zh'
                                ? `显示 ${filteredVehicles.length} 辆车`
                                : locale === 'hi'
                                  ? `${filteredVehicles.length} वाहन दिखाएं`
                                  : locale === 'ja'
                                    ? `${filteredVehicles.length} 台の車両を表示`
                                    : locale === 'it'
                                      ? `Mostra ${filteredVehicles.length} veicoli`
                                      : locale === 'pl'
                                        ? `Pokaż ${filteredVehicles.length} pojazdów`
                                        : `Show ${filteredVehicles.length} vehicles`}
                    </button>
                  </div>
                </div>
              </div>,
              document.body
            )}

            <div className="relative col-span-3 w-full flex flex-col gap-[1.5625rem]">
              <VehiclesCategory
                filters={filters}
                onToggleFilter={toggleFilter}
                onUpdateFilter={updateFilter}
                onReset={resetFilters}
              />

              {/* Vehicle Results Header: Count on Left, Sort Filter on Right */}
              <div className="flex flex-row items-center justify-between w-full pt-[0.25rem] gap-2">
                <p className="text-black text-[0.875rem] sm:text-[0.9375rem] md:text-[1rem] font-medium">
                  {loading
                    ? (locale === 'fr'
                      ? 'Recherche de véhicules...'
                      : locale === 'ru'
                        ? 'Поиск автомобилей...'
                        : locale === 'de'
                          ? 'Fahrzeuge werden gesucht...'
                          : locale === 'tr'
                            ? 'Araçlar aranıyor...'
                            : locale === 'zh'
                              ? '正在搜索车辆...'
                              : locale === 'hi'
                                ? 'वाहन खोजे जा रहे हैं...'
                                : locale === 'ja'
                                  ? '車両を検索中...'
                                  : locale === 'it'
                                    ? 'Ricerca veicoli in corso...'
                                    : locale === 'pl'
                                      ? 'Wyszukiwanie pojazdów...'
                                      : 'Searching vehicles...')
                    : hasSelectedFilters
                      ? (locale === 'fr'
                        ? `Affichage de ${filteredVehicles.length} sur ${availableVehicles.length} offres`
                        : locale === 'ru'
                          ? `Показано ${filteredVehicles.length} из ${availableVehicles.length} предложений`
                          : locale === 'de'
                            ? `${filteredVehicles.length} von ${availableVehicles.length} Angeboten angezeigt`
                            : locale === 'tr'
                              ? `${availableVehicles.length} tekliften ${filteredVehicles.length} tanesi gösteriliyor`
                              : locale === 'zh'
                                ? `显示 ${availableVehicles.length} 个优惠中的 ${filteredVehicles.length} 个`
                                : locale === 'hi'
                                  ? `${availableVehicles.length} में से ${filteredVehicles.length} ऑफ़र दिखाए जा रहे हैं`
                                  : locale === 'ja'
                                    ? `${availableVehicles.length} 件中 ${filteredVehicles.length} 件のプランを表示`
                                    : locale === 'it'
                                      ? `Mostrati ${filteredVehicles.length} su ${availableVehicles.length} offerte`
                                      : locale === 'pl'
                                        ? `Wyświetlanie ${filteredVehicles.length} z ${availableVehicles.length} ofert`
                                        : `Showing ${filteredVehicles.length} out of ${availableVehicles.length} offers`)
                      : (locale === 'fr'
                        ? `${filteredVehicles.length} véhicules trouvés`
                        : locale === 'ru'
                          ? `${filteredVehicles.length} автомобилей найдено`
                          : locale === 'de'
                            ? `${filteredVehicles.length} Fahrzeuge gefunden`
                            : locale === 'tr'
                              ? `${filteredVehicles.length} araç bulundu`
                              : locale === 'zh'
                                ? `找到 ${filteredVehicles.length} 辆车`
                                : locale === 'hi'
                                  ? `${filteredVehicles.length} वाहन मिले`
                                  : locale === 'ja'
                                    ? `${filteredVehicles.length} 台の車両が見つかりました`
                                    : locale === 'it'
                                      ? `${filteredVehicles.length} veicoli trovati`
                                      : locale === 'pl'
                                        ? `Znaleziono ${filteredVehicles.length} pojazdów`
                                        : `${filteredVehicles.length} of vehicles found`)}
                </p>

                <div className="flex items-center gap-[0.5rem] shrink-0">
                  {/* Mobile Filters Toggle Button */}
                  <button
                    type="button"
                    onClick={() => setIsMobileFiltersOpen(true)}
                    className="lg:hidden inline-flex items-center gap-1.5 rounded-[0.5rem] border border-[#D9D9D9] bg-white hover:border-[#601B59] px-2.5 sm:px-3 py-[0.4375rem] text-[0.8125rem] sm:text-[0.875rem] font-medium text-black transition-colors cursor-pointer"
                  >
                    <SlidersHorizontal size={14} className="text-[#601B59]" />
                    <span>{locale === 'fr' ? 'Filtres' : locale === 'ru' ? 'Фильтры' : locale === 'de' ? 'Filter' : locale === 'tr' ? 'Filtreler' : locale === 'zh' ? '筛选' : locale === 'hi' ? 'फ़िल्टर' : locale === 'ja' ? 'フィルター' : locale === 'it' ? 'Filtri' : locale === 'pl' ? 'Filtry' : 'Filters'}</span>
                    {activeFiltersCount > 0 && (
                      <span className="flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full bg-[#601B59] text-[0.625rem] sm:text-[0.6875rem] font-bold text-white">
                        {activeFiltersCount}
                      </span>
                    )}
                  </button>

                  <label
                    htmlFor="vehicle-sort-select"
                    className="text-[0.875rem] text-[#6B6B6B] font-medium hidden sm:inline"
                  >
                    {locale === 'fr'
                      ? 'Trier par :'
                      : locale === 'ru'
                        ? 'Сортировка:'
                        : locale === 'de'
                          ? 'Sortieren nach:'
                          : locale === 'tr'
                            ? 'Sıralama:'
                            : locale === 'zh'
                              ? '排序方式：'
                              : locale === 'hi'
                                ? 'क्रमबद्ध करें:'
                                : locale === 'ja'
                                  ? '並び替え：'
                                  : locale === 'it'
                                    ? 'Ordina per:'
                                    : locale === 'pl'
                                      ? 'Sortuj według:'
                                      : 'Sort by:'}
                  </label>
                  <div className="relative">
                    <select
                      id="vehicle-sort-select"
                      value={sortBy}
                      onChange={(e) =>
                        setSortBy(
                          e.target.value as 'recommended' | 'price-asc' | 'price-desc'
                        )
                      }
                      className="appearance-none bg-white border border-[#D9D9D9] hover:border-[#601B59] focus:border-[#601B59] rounded-[0.5rem] py-[0.4375rem] pl-[0.625rem] sm:pl-[0.875rem] pr-[1.875rem] sm:pr-[2.25rem] text-[0.8125rem] sm:text-[0.875rem] font-medium text-black cursor-pointer transition-colors focus:outline-none"
                    >
                      <option value="recommended">
                        {locale === 'fr'
                          ? 'Recommandé'
                          : locale === 'ru'
                            ? 'Рекомендуемые'
                            : locale === 'de'
                              ? 'Empfohlen'
                              : locale === 'tr'
                                ? 'Önerilen'
                                : locale === 'zh'
                                  ? '推荐'
                                  : locale === 'hi'
                                    ? 'अनुशंसित'
                                    : locale === 'ja'
                                      ? 'おすすめ'
                                      : locale === 'it'
                                        ? 'Consigliati'
                                        : locale === 'pl'
                                          ? 'Polecane'
                                          : 'Recommended'}
                      </option>
                      <option value="price-asc">
                        {locale === 'fr'
                          ? 'Prix : croissant'
                          : locale === 'ru'
                            ? 'Цена: по возрастанию'
                            : locale === 'de'
                              ? 'Preis aufsteigend'
                              : locale === 'tr'
                                ? 'Fiyat: düşükten yükseğe'
                                : locale === 'zh'
                                  ? '价格从低到高'
                                  : locale === 'hi'
                                    ? 'मूल्य: कम से अधिक'
                                    : locale === 'ja'
                                      ? '料金の安い順'
                                      : locale === 'it'
                                        ? 'Prezzo: dal più basso'
                                        : locale === 'pl'
                                          ? 'Cena: od najniższej'
                                          : 'Price low to high'}
                      </option>
                      <option value="price-desc">
                        {locale === 'fr'
                          ? 'Prix : décroissant'
                          : locale === 'ru'
                            ? 'Цена: по убыванию'
                            : locale === 'de'
                              ? 'Preis absteigend'
                              : locale === 'tr'
                                ? 'Fiyat: yüksekten düşüğe'
                                : locale === 'zh'
                                  ? '价格从高到低'
                                  : locale === 'hi'
                                    ? 'मूल्य: अधिक से कम'
                                    : locale === 'ja'
                                      ? '料金の高い順'
                                      : locale === 'it'
                                        ? 'Prezzo: dal più alto'
                                        : locale === 'pl'
                                          ? 'Cena: od najwyższej'
                                          : 'Price high to low'}
                      </option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-[0.5rem] sm:pr-[0.75rem] text-[#6B6B6B]">
                      <ArrowUpDown size={14} />
                    </div>
                  </div>
                </div>
              </div>

              <VehiclesList
                vehicles={filteredVehicles}
                loading={loading}
                error={error}
                onSelectVehicle={handleSelectVehicle}
                driverAge={Number(driverAge)}
                days={rentalDays}
                pickupLocation={pickUpLocationDetails}
                currentVehicleClassId={currentVehicleClassId}
              />
            </div>
          </div>
        )}

        {/* --------------------- STEP: plans & extras ------------------------ */}
        {step == 'extras' && (
          <div className="flex flex-col lg:grid lg:grid-cols-6 relative gap-[1.5625rem] w-full min-h-[100px]">
            <div className="w-full lg:col-span-4 flex flex-col gap-[1.5625rem]">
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

            <div className="w-full lg:col-span-2 flex flex-col gap-[1.5625rem] lg:self-start lg:sticky lg:top-[1.5rem]">
              <SummaryCard
                vehicle={selectedVehicle}
                planPricing={selectedPlanPricing}
                taxes={summaryTaxes}
                totalPrice={summaryTotalPrice}
                rentalDays={rentalDays}
                extras={summaryExtras}
                pickupLocation={pickUpLocationDetails}
                dropoffLocation={dropOffLocationDetails}
                pickupDate={pickUpDate}
                dropoffDate={dropOffDate}
                pickupTime={pickUpTime}
                dropoffTime={dropOffTime}
                onContinue={handleModifyBooking}
                submitting={modificationSubmitting}
                error={modificationError}
              />
            </div>
          </div>
        )}

        {/* Full-screen "Please Wait" overlay while the booking loads or
            the direct extras entry resolves its vehicle list */}
        <LoadingOverlay
          show={
            loadingBooking ||
            (directExtrasEntry &&
              !directExtrasApplied.current &&
              !error &&
              currentVehicleClassId !== null)
          }
        />
      </div>

      {/* ------------------- Success modal: booking modified ------------------ */}
      {modificationSuccess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-[1.25rem]">
          <div className="relative w-full max-w-[28rem] rounded-[0.625rem] bg-white p-[2.1875rem]">
            <button
              type="button"
              onClick={() => setModificationSuccess(false)}
              aria-label="Close"
              className="absolute right-[1.25rem] top-[1.25rem] text-[#666] transition-colors hover:text-black"
            >
              <X size={20} strokeWidth={2} />
            </button>

            <div className="flex flex-col items-center gap-[0.9375rem] text-center">
              <h4>{t('reservation_update.modal_title')}</h4>
              <p className="max-w-[21rem]">
                {t('reservation_update.modal_description')}
              </p>
              <button
                type="button"
                onClick={() =>
                  router.push(`/account/booking/${bookingId}`)
                }
                className="min-h-[2.8125rem] w-fit whitespace-nowrap rounded-[0.625rem] border border-[#601B59] bg-[#601B59] px-[1.875rem] text-[1rem] font-medium text-white transition-colors duration-300 hover:bg-white hover:text-black"
              >
                {t('reservation_update.back_to_booking')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
