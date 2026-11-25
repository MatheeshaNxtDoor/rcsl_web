'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowUpDown, SlidersHorizontal, X, Clock } from 'lucide-react';

import FiltersCard from './FiltersCard';
import VehiclesCategory from './VehiclesCategory';
import VehiclesList from './VehiclesList';
import PlansSection from './PlansSection';
import ExtrasSection from './ExtrasSectionNew';
import SummaryCard from './SummaryCardNew';
import StepsWidget from './StepsWidgetNew';
import ImportantInfo from './ImportantInfo';
import DriverDetailsForm from './DriverDetailsForm';
import PaymentSection from './PaymentSection';
import ReservationEngine from '@/components/common/ReservationForm';
import AuthModal from '@/components/common/AuthModal';
import LoadingOverlay from '@/components/common/LoadingOverlay';
import Button from '@/components/common/Button';
import {
  trackSearchVehicles,
  trackSelectVehicle,
  trackAddExtrasPlans,
  trackStartCheckout,
  trackBookingConfirmed,
} from '@/lib/analytics';
import type { FleetLocation } from '@/lib/hq-api/location-fetcher';
import type {
  ExtrasCharge,
  Filters,
  RentalPackage,
  SelectedPlanPricing,
  Step,
  SummaryExtraRow,
  SummaryTaxRow,
  TaxDetail,
  Vehicle,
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

const YOUNG_DRIVER_CHARGE_ID = Number(
  '26'
);

export default function ReservationFlow() {
  const t = useTranslations('');
  const locale = useLocale();

  const router = useRouter();
  const searchParams = useSearchParams();

  /* ------------------------- Step navigation state ------------------------ */

  // The flow opens on the date-selection form when the URL is missing the
  // pickup / return locations or times, and goes straight to vehicle
  // selection once they are all present.
  const hasReservationCriteria = Boolean(
    searchParams.get('pick_up_location') &&
    (searchParams.get('same_return_location') === 'true'
      ? searchParams.get('pick_up_location')
      : searchParams.get('drop_off_location')) &&
    searchParams.get('pick_up_time') &&
    searchParams.get('drop_off_time')
  );

  const [step, setStep] = useState<Step>(
    hasReservationCriteria ? 'select-vehicle' : 'date-selection'
  );

  /* ------------------- Auto-scroll to top on step change ------------------ */

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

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
  const [limitedMileage, setLimitedMileage] = useState(
    () => searchParams.get('limited_mileage') === 'true'
  );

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

  // Selected pick-up / drop-off locations (id + name), resolved from the URL ids
  const pickUpLocationDetails =
    locations.find((location) => location.id === pickUpLocation) ?? null;
  const dropOffLocationDetails =
    locations.find((location) => location.id === effectiveDropOffLocation) ??
    null;

  /* ------- Keep criteria in sync when the URL changes (form re-submit) ---- */

  // Only criteria params reset the flow — appending ?cart=<id> must not.
  const criteriaSignature = [
    searchParams.get('pick_up_location') ?? '',
    searchParams.get('drop_off_location') ?? '',
    searchParams.get('same_return_location') ?? '',
    searchParams.get('pick_up_date') ?? '',
    searchParams.get('drop_off_date') ?? '',
    searchParams.get('pick_up_time') ?? '',
    searchParams.get('drop_off_time') ?? '',
    searchParams.get('driver_age') ?? '',
    searchParams.get('limited_mileage') ?? '',
  ].join('|');


  const queryCouponCode =
    searchParams.get('coupon_code')?.trim() ||
    searchParams.get('coupon')?.trim() ||
    '';



  // router.push('/reserve?...') is a soft navigation: the useState
  // initializers above do NOT re-run, so re-read the params here.
  useEffect(() => {
    setPickUpLocation(searchParams.get('pick_up_location') ?? '');
    setDropOffLocation(searchParams.get('drop_off_location') ?? '');
    setPickUpDate(searchParams.get('pick_up_date') ?? '');
    setDropOffDate(searchParams.get('drop_off_date') ?? '');
    setPickUpTime(searchParams.get('pick_up_time') ?? '');
    setDropOffTime(searchParams.get('drop_off_time') ?? '');
    setDriverAge(searchParams.get('driver_age') ?? '');
    setLimitedMileage(searchParams.get('limited_mileage') === 'true');

    // New criteria invalidate everything chosen downstream
    setSelectedVehicle(null);
    setSelectedPackageId(null);
    setSelectedPlanPricing(null);
    setSelectedExtras({});
    setCouponCode('');
    setAppliedCouponCode('');
    setCouponStatus('idle');
    setCouponError('');
    setAppliedDiscountNames([]);
    setAppliedSavings(null);
    setStep(hasReservationCriteria ? 'select-vehicle' : 'date-selection');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [criteriaSignature]);

  /* ----------------------- Vehicle selection & filters -------------------- */

  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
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
  // True when the driver's age is below the selected vehicle's minimumDriverAge
  const [youngDriverForced, setYoungDriverForced] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [pendingBookingData, setPendingBookingData] = useState<{
    bookingNumber: string;
    message: string;
  } | null>(null);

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

  // Discount code: input value vs the one actually applied to the pricing
  const [couponCode, setCouponCode] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState('');
  const [couponStatus, setCouponStatus] = useState<
    'idle' | 'validating' | 'applied'
  >('idle');
  const [couponError, setCouponError] = useState('');
  const [appliedDiscountNames, setAppliedDiscountNames] = useState<string[]>(
    []
  );

  // How much the coupon saves (HQ's discounted_amount), shown as info only
  const [appliedSavings, setAppliedSavings] = useState<{
    currency: string;
    amount: number;
  } | null>(null);

  /* ------------------ Saved cart, auth modal & form prefill --------------- */

  const [cartId, setCartId] = useState<string | null>(null);
  const [flightNumber, setFlightNumber] = useState('');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [prefillRefreshKey, setPrefillRefreshKey] = useState(0);

  // Payment step: Pay in Full vs Pay Partial (50% shown; HQ decides the charge)
  const [paymentType, setPaymentType] = useState<'full' | 'partial'>('full');
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);
  const [paymentError, setPaymentError] = useState('');

  // Full-screen "Please Wait" overlay for background API work
  const [busyCount, setBusyCount] = useState(0);

  function busyStart() {
    setBusyCount((count) => count + 1);
  }

  function busyStop() {
    setBusyCount((count) => Math.max(0, count - 1));
  }

  // Stays true from page load until the ?cart= restore finishes (or fails),
  // so the user never sees the flow flash through earlier steps
  const [cartRestorePending, setCartRestorePending] = useState(
    () => Boolean(searchParams.get('cart'))
  );

  const pathname = usePathname();

  /* ------ Auto-open the auth modal when returning from Google OAuth ------ */

  useEffect(() => {
    const oauth = searchParams.get('oauth');

    if (oauth === 'new' || oauth === 'error') {
      setAuthModalOpen(true);
    }
  }, [searchParams]);

  /* --------- Save (or update) the cart whenever the review step set ------- */

  useEffect(() => {
    const isReviewStep = step === 'finalize-kyc' || step === 'finalize-payment';

    if (!isReviewStep || !selectedVehicle || !selectedPackageId) return;

    saveCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    step,
    selectedVehicle,
    selectedPackageId,
    selectedExtras,
    appliedCouponCode,
    cartId,
  ]);


  /* -------- Apply query coupon only when the fourth step is reached -------- */

  useEffect(() => {
    const isFourthStep = step === 'finalize-kyc';

    if (!isFourthStep || !queryCouponCode) {
      return;
    }

    // Avoid triggering validation repeatedly for the same code.
    if (
      appliedCouponCode === queryCouponCode &&
      (couponStatus === 'validating' || couponStatus === 'applied')
    ) {
      return;
    }

    setCouponCode(queryCouponCode);
    setCouponError('');
    setCouponStatus('validating');
    setAppliedCouponCode(queryCouponCode);
    setAppliedDiscountNames([]);
    setAppliedSavings(null);
  }, [
    step,
    queryCouponCode,
    appliedCouponCode,
    couponStatus,
  ]);


  // Saves (or updates) the cart with the current selection and pins its id
  // on the URL. Also used to claim the guest cart right after modal login,
  // since /api/cart attaches the freshly-authenticated profile server-side.
  async function saveCart() {
    busyStart();

    try {
      const response = await fetch('/api/cart', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          cart_id: cartId ?? undefined,
          pick_up_date: pickUpDate,
          drop_off_date: dropOffDate,
          pick_up_time: toHoursAndMinutes(pickUpTime),
          drop_off_time: toHoursAndMinutes(dropOffTime),
          pick_up_location: pickUpLocation,
          drop_off_location: effectiveDropOffLocation,
          vehicle_class_id: selectedVehicle!.id,
          coupon_code: appliedCouponCode || undefined,
          flight_number: flightNumber || undefined,
          ...(limitedMileage ? { limited_mileage: true } : {}),
          additional_charges: [
            { id: selectedPackageId, quantity: 1 },
            ...Object.entries(selectedExtras).map(([chargeId, quantity]) => ({
              id: Number(chargeId),
              quantity,
            })),
          ],
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Cart API failed');
      }

      // First save: remember the id and pin it on the URL for OAuth return
      if (!cartId && data.cartId) {
        setCartId(data.cartId);

        const params = new URLSearchParams(searchParams.toString());
        params.set('cart', data.cartId);
        router.replace(`?${params.toString()}`, { scroll: false });
      }
    } catch (error) {
      console.error('Could not save the cart:', error);
    } finally {
      busyStop();
    }
  }

  /* ------- Restore selections from ?cart=<id> (e.g. after OAuth) ---------- */

  const cartRestoreAttempted = useRef(false);

  useEffect(() => {
    if (cartRestoreAttempted.current) return;

    const cartParam = searchParams.get('cart');
    if (!cartParam) return;

    // Wait for the vehicles list: the vehicle object is restored from it.
    // If the fetch failed or returned nothing, don't leave the overlay up.
    if (vehicles.length === 0) {
      if (!loading) setCartRestorePending(false);
      return;
    }

    cartRestoreAttempted.current = true;
    busyStart();

    async function restoreCart() {
      try {
        const response = await fetch(`/api/cart?id=${cartParam}`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Cart API failed');
        }

        const cart = data.cart;
        const charges: { additionalChargeId: number; quantity: number }[] =
          data.additionalCharges ?? [];

        const vehicle = vehicles.find(
          (item) => item.id === Number(cart.vehicleClassId)
        );

        if (!vehicle) {
          throw new Error('Saved vehicle is no longer available');
        }

        setSelectedVehicle(vehicle);
        setCartId(cart.id);

        // Plan charges vs extras — split them using the DB package records
        const packagesResponse = await fetch('/api/packages');
        const packagesData = await packagesResponse.json();
        const packageIds = new Set<number>(
          (packagesData.packages ?? []).map(
            (pkg: { packageId: number }) => pkg.packageId
          )
        );

        const restoredExtras: Record<number, number> = {};

        for (const charge of charges) {
          if (packageIds.has(charge.additionalChargeId)) {
            setSelectedPackageId(charge.additionalChargeId);
          } else {
            restoredExtras[charge.additionalChargeId] = charge.quantity;
          }
        }

        setSelectedExtras(restoredExtras);

        if (cart.couponCode) {
          setCouponCode(cart.couponCode);
          setAppliedCouponCode(cart.couponCode);
        }

        if (cart.limitedMileage !== undefined && cart.limitedMileage !== null) {
          setLimitedMileage(Boolean(cart.limitedMileage));
        }

        setStep('finalize-kyc');
      } catch (error) {
        console.error('Could not restore the cart:', error);
      } finally {
        setCartRestorePending(false);
        busyStop();
      }
    }

    restoreCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicles, searchParams]);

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
            ...(limitedMileage ? { limited_mileage: true } : {}),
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
    limitedMileage,
  ]);

  /* ------- Fetch plans & charges when the extras step becomes active ------ */

  useEffect(() => {
    const needsPlans =
      step === 'extras' || step === 'finalize-kyc' || step === 'finalize-payment';

    if (!needsPlans || !selectedVehicle) return;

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

        // Mandatory addons are always selected and can't be removed. Plan
        // charges are skipped — the plans section manages its own selection.
        const planChargeIds = new Set(
          (packagesData.packages ?? []).map(
            (pkg: { packageId: number }) => pkg.packageId
          )
        );

        setSelectedExtras((currentExtras) => {
          let nextExtras = currentExtras;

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

          // If the driver is younger than the vehicle's minimum age, force-add
          // the young driver surcharge (regardless of HQ mandatory flag).
          if (
            youngDriverForced &&
            YOUNG_DRIVER_CHARGE_ID &&
            charges.some((c) => c.id === YOUNG_DRIVER_CHARGE_ID) &&
            !nextExtras[YOUNG_DRIVER_CHARGE_ID]
          ) {
            if (nextExtras === currentExtras) nextExtras = { ...currentExtras };
            nextExtras[YOUNG_DRIVER_CHARGE_ID] = 1;
          }

          return nextExtras;
        });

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

  /* --- Revalidate prices with HQ on review steps and coupon changes ------ */

  useEffect(() => {
    const isReviewStep = step === 'finalize-kyc' || step === 'finalize-payment';

    if (!isReviewStep || !selectedVehicle || !selectedPackageId) {
      return;
    }

    async function revalidatePrices() {
      busyStart();

      try {
        // Plan as bare id; extras as "id" (qty 1) or "id_quantity" (qty > 1)
        const chargeParams = [
          `${selectedPackageId}`,
          ...Object.entries(selectedExtras).map(([chargeId, quantity]) =>
            quantity > 1 ? `${chargeId}_${quantity}` : chargeId
          ),
        ];

        const response = await fetch('/api/revalidation', {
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
            additional_charges: chargeParams,
            coupon_code: appliedCouponCode || undefined,
            ...(limitedMileage ? { limited_mileage: true } : {}),
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          console.error('Revalidation API failed:', {
            status: response.status,
            response: data,
          });

          // Invalid coupon (or other HQ error): show it under the input and
          // roll back the applied code so prices stay as they were.
          setCouponError(data.error || 'Invalid discount code');
          setAppliedCouponCode('');
          setCouponStatus('idle');
          setAppliedDiscountNames([]);
          setAppliedSavings(null);
          return;
        }

        // Success: with a coupon it's applied, without one we're back to idle
        setCouponError('');
        setCouponStatus(appliedCouponCode ? 'applied' : 'idle');
        setAppliedDiscountNames(
          Array.isArray(data.discounts)
            ? data.discounts.map((discount: { name: string }) => discount.name)
            : []
        );

        // Savings from the coupon (shown separately; prices stay original)
        const savingsAmount = Array.isArray(data.discounts)
          ? data.discounts.reduce(
            (sum: number, discount: { amount: { amount: string } }) =>
              sum + parseFloat(discount.amount.amount),
            0
          )
          : 0;

        setAppliedSavings(
          savingsAmount > 0
            ? {
              currency: data.discounts[0].amount.currency,
              amount: savingsAmount,
            }
            : null
        );

        // With a coupon active, the discounted prices HQ returns are NOT
        // written back — vehicle/plan/extras keep their original prices.
        if (!appliedCouponCode) {
          if (Array.isArray(data.additionalChargesDetails)) {
            setAdditionalCharges(data.additionalChargesDetails);
          }

          if (data.vehiclePrice) {
            setSelectedVehicle((currentVehicle) =>
              currentVehicle
                ? {
                  ...currentVehicle,
                  totalPrice: parseFloat(data.vehiclePrice.withTaxes.amount),
                  totalPriceWithoutTaxes: parseFloat(
                    data.vehiclePrice.withoutTaxes.amount
                  ),
                }
                : currentVehicle
            );
          }
        }

        if (Array.isArray(data.taxesDetails)) {
          setTaxDetails(data.taxesDetails);
        }
      } catch (error) {
        console.error('Price revalidation failed:', error);
      } finally {
        busyStop();
      }
    }

    revalidatePrices();
    // selectedVehicle is intentionally not a dep: updating it here must not
    // refire the revalidation. Fires on step / selection / criteria changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    step,
    selectedPackageId,
    selectedExtras,
    appliedCouponCode,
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
    return vehicles.filter((v) => v.quantity === undefined || v.quantity > 0);
  }, [vehicles]);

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
    trackSelectVehicle({
      id: vehicle.id,
      name: vehicle.name,
      category: vehicle.category,
      transmission: vehicle.transmission,
      dailyRate: vehicle.baseDailyPrice,
      totalPrice: vehicle.totalPriceWithoutTaxes,
    });
    const ageNum = Number(driverAge);
    const isYoungDriver =
      YOUNG_DRIVER_CHARGE_ID > 0 &&
      ageNum > 0 &&
      vehicle.minimumDriverAge > 0 &&
      ageNum < vehicle.minimumDriverAge;
    setYoungDriverForced(isYoungDriver);
    // Reset any previously forced young driver selection if not applicable
    if (!isYoungDriver) {
      setSelectedExtras((prev) => {
        if (!prev[YOUNG_DRIVER_CHARGE_ID]) return prev;
        const next = { ...prev };
        // Only remove if it wasn't HQ-mandatory (we re-apply mandatory ones on
        // extras load anyway)
        delete next[YOUNG_DRIVER_CHARGE_ID];
        return next;
      });
    }
    setStep('extras');
  }

  // Steps widget: navigates back to an earlier step (selections are kept)
  function handleNavigateToStep(step: Step) {
    setPaymentError('');
    setCouponError('');
    setError('');
    setStep(step);
  }

  function handleSelectPackage(packageId: number) {
    setSelectedPackageId(packageId);
    const selectedPkg = rentalPackages.find((pkg) => pkg.packageId === packageId);
    const charge = additionalCharges.find((item) => item.id === packageId);
    if (selectedPkg) {
      trackAddExtrasPlans({
        type: 'plan',
        id: packageId,
        name: selectedPkg.packageKey,
        price: charge ? parseFloat(charge.totalPrice.withTaxes.amount) : undefined,
      });
    }
  }

  // Summary card: advances to the KYC/review step
  function handleContinueToReview() {
    trackStartCheckout({
      vehicleId: selectedVehicle?.id,
      vehicleName: selectedVehicle?.name,
      planName: selectedPlanPricing?.packageKey,
      extrasCount: Object.keys(selectedExtras).length,
      totalAmount: summaryTotalPrice,
      rentalDays,
    });
    setStep('finalize-kyc');
  }

  function gtagReportConversion(url: string, amount: number, bookingNumber: string) {
    let redirected = false;
    const redirect = () => {
      if (!redirected && url) {
        redirected = true;
        window.location.href = url;
      }
    };

    // Safety fallback: redirect after 1s if gtag is blocked by adblockers
    const fallbackTimer = setTimeout(redirect, 1000);

    const callback = () => {
      clearTimeout(fallbackTimer);
      redirect();
    };

    if (typeof window !== 'undefined' && typeof (window as any).gtag === 'function') {
      (window as any).gtag('event', 'conversion', {
        send_to: 'AW-18494161085/9OIvCNO1yLwdEL2B2vJE',
        value: amount || 1.0,
        currency: 'USD',
        transaction_id: bookingNumber || '',
        event_callback: callback,
      });
    } else {
      clearTimeout(fallbackTimer);
      redirect();
    }

    return false;
  }


  // Payment step: confirm the booking on HQ, then redirect to the payment link
  async function handleConfirmAndPay() {
    if (!cartId || paymentSubmitting) return;

    setPaymentError('');
    setPaymentSubmitting(true);
    busyStart();

    try {
      const response = await fetch('/api/booking/confirm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          cartId,
          paymentType,
          locale,
          totalAmount: summaryTotalPrice,
          flightNumber: flightNumber || undefined,
          ...(limitedMileage ? { limited_mileage: true } : {}),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Booking confirmation failed');
      }

      if (data.exceedsLimit || !data.paymentLink) {
        setPendingBookingData({
          bookingNumber: data.bookingNumber || '',
          message:
            data.message ||
            'This booking exceeds the 2000 USD limit that supported by our payment gateway. Your booking is placed as "Pending" and one of our support agent will reach to you',
        });
        trackBookingConfirmed({
          bookingNumber: data.bookingNumber || '',
          amount: summaryTotalPrice,
          currency: 'USD',
          vehicleName: selectedVehicle?.name,
          paymentType,
          status: 'pending',
        });
        setPaymentSubmitting(false);
        busyStop();
        return;
      }

      gtagReportConversion(data.paymentLink, summaryTotalPrice, data.bookingNumber || '');
      //window.location.href = data.paymentLink;
    } catch (error) {
      console.error('Confirm & pay failed:', error);
      setPaymentError(
        error instanceof Error ? error.message : 'Something went wrong'
      );
      setPaymentSubmitting(false);
      busyStop();
    }
  }

  // Applies the typed coupon — locks the field while HQ validates it
  function handleApplyCoupon() {
    if (!couponCode.trim() || couponStatus === 'validating') return;

    setCouponError('');
    setCouponStatus('validating');
    setAppliedCouponCode(couponCode.trim());
  }

  // Removes the applied coupon and revalidates without it
  function handleRemoveCoupon() {
    setCouponError('');
    setCouponStatus('validating');
    setAppliedCouponCode('');
    setAppliedSavings(null);
    setAppliedDiscountNames([]);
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

    return additionalCharges.filter((charge) => {
      if (packageIds.has(charge.id)) return false;
      // Hide the young driver charge unless it's been force-triggered by the
      // driver's age being below the vehicle's minimumDriverAge.
      if (YOUNG_DRIVER_CHARGE_ID && charge.id === YOUNG_DRIVER_CHARGE_ID && !youngDriverForced) return false;
      return true;
    });
  }, [additionalCharges, rentalPackages, youngDriverForced]);

  // Toggling a card selects it with quantity 1; quantity 0 deselects it.
  // Mandatory addons AND forced young driver charge stay selected.
  function handleToggleExtra(chargeId: number) {
    const charge = additionalCharges.find((item) => item.id === chargeId);
    // Protect HQ-mandatory charges and the forced young driver surcharge
    const isProtected =
      (charge?.mandatory && selectedExtras[chargeId]) ||
      (youngDriverForced && chargeId === YOUNG_DRIVER_CHARGE_ID);
    if (isProtected) return;

    setSelectedExtras((currentExtras) => {
      const nextExtras = { ...currentExtras };

      if (nextExtras[chargeId]) {
        delete nextExtras[chargeId];
      } else {
        nextExtras[chargeId] = 1;
        if (charge) {
          trackAddExtrasPlans({
            type: 'extra',
            id: chargeId,
            name: charge.label,
            price: parseFloat(charge.totalPrice.withTaxes.amount),
            quantity: 1,
          });
        }
      }

      return nextExtras;
    });
  }

  function handleExtraQuantityChange(chargeId: number, quantity: number) {
    const charge = additionalCharges.find((item) => item.id === chargeId);

    // Mandatory addons and forced young driver charge can't drop below one
    const isProtected =
      (charge?.mandatory && quantity < 1) ||
      (youngDriverForced && chargeId === YOUNG_DRIVER_CHARGE_ID && quantity < 1);
    if (isProtected) return;

    setSelectedExtras((currentExtras) => {
      const nextExtras = { ...currentExtras };

      if (quantity <= 0) {
        delete nextExtras[chargeId];
      } else {
        nextExtras[chargeId] = quantity;
        if (charge) {
          trackAddExtrasPlans({
            type: 'extra',
            id: chargeId,
            name: charge.label,
            price: parseFloat(charge.totalPrice.withTaxes.amount),
            quantity,
          });
        }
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

  // Total reflects the coupon savings (rows themselves keep original prices)
  const summaryTotalPrice = Math.max(
    0,
    summarySubtotal + summaryTaxTotal - (appliedSavings?.amount ?? 0)
  );

  // Refundable security deposit of the selected plan (for the KYC info card)
  const selectedSecurityDeposit = selectedPlanPricing?.packageKey
    ? (selectedVehicle?.security_deposits?.[selectedPlanPricing.packageKey] ??
      null)
    : null;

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
          currency: charge.totalPrice.withTaxes.currency,
          amount: quantity * parseFloat(charge.totalPrice.withTaxes.amount),
        },
      ];
    }
  );

  /* --------------------- Steps widget derived values ---------------------- */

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

  /* --------------------------------- Render ------------------------------- */

  return (
    <div className="section relative">
      <div className="content-wrapper relative z-10 flex flex-col items-center justify-center gap-[1.5652rem] !pt-[5rem]">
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
            appliedSavings={appliedSavings}
            onNavigate={handleNavigateToStep}
          />
        </div>



        {/* ----------------- STEP: rental location and dates ----------------- */}
        {step == 'date-selection' && (
          <div className="w-full flex justify-center">
            <ReservationEngine
              locations={locations}
              initialValues={{
                pickupLocation: pickUpLocation,
                dropoffLocation: dropOffLocation,
                sameReturnLocation,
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
                  className={`fixed inset-0 bg-black/50 ${isClosingMobileFilters ? 'animate-fade-out-overlay' : 'animate-fade-in-overlay'
                    }`}
                  onClick={closeMobileFilters}
                />

                {/* Drawer Content */}
                <div
                  className={`relative ml-auto flex h-full w-full max-w-sm flex-col bg-white shadow-2xl z-[1000000] ${isClosingMobileFilters ? 'animate-drawer-slide-out' : 'animate-drawer-slide-in'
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
                  onSelectPackage={handleSelectPackage}
                />
              </div>

              {!packagesLoading && !packagesError && addonCharges.length > 0 && (
                <div className="w-full flex flex-col gap-[0.625rem]">
                  <h5>{t('reservation_page.plans_and_extras.extras')}</h5>

                  {youngDriverForced && selectedVehicle && (
                    <div className="flex items-start gap-3 rounded-[0.5rem] border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                      <span className="mt-0.5 shrink-0 text-amber-500">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
                          <path fillRule="evenodd" d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003ZM12 8.25a.75.75 0 0 1 .75.75v3.75a.75.75 0 0 1-1.5 0V9a.75.75 0 0 1 .75-.75Zm0 8.25a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Z" clipRule="evenodd" />
                        </svg>
                      </span>
                      <p>
                        <strong>Young Driver Surcharge applied.</strong>{' '}The selected vehicle requires a minimum driver age of{' '}
                        <strong>{selectedVehicle.minimumDriverAge}</strong>, but your declared age is{' '}
                        <strong>{driverAge}</strong>. A Young Driver surcharge has been automatically added and cannot be removed.
                      </p>
                    </div>
                  )}

                  <ExtrasSection
                    addons={addonCharges}
                    selectedExtras={selectedExtras}
                    youngDriverForcedId={youngDriverForced ? YOUNG_DRIVER_CHARGE_ID : 0}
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
                onContinue={handleContinueToReview}
                pickupLocation={pickUpLocationDetails}
                dropoffLocation={dropOffLocationDetails}
                pickupDate={pickUpDate}
                dropoffDate={dropOffDate}
                pickupTime={pickUpTime}
                dropoffTime={dropOffTime}
                limitedMileage={limitedMileage}
              />

            </div>
          </div>
        )}

        {/* --------------------- STEP: Finalize (KYC Info) --------------------- */}
        {step == 'finalize-kyc' && (
          <div className="flex flex-col lg:grid lg:grid-cols-6 relative gap-[1.5625rem] w-full min-h-[100px]">

            <div className='w-full lg:col-span-4 flex flex-col gap-[1.5625rem]'>
              <ImportantInfo
                pickUpTime={pickUpTime}
                securityDeposit={selectedSecurityDeposit}
              />

              <DriverDetailsForm
                onOpenAuth={() => setAuthModalOpen(true)}
                refreshKey={prefillRefreshKey}
                onLoadingChange={(loading) =>
                  setBusyCount((count) =>
                    loading ? count + 1 : Math.max(0, count - 1)
                  )
                }
                reservation={{
                  pickUpDate,
                  dropOffDate,
                  pickUpTime: toHoursAndMinutes(pickUpTime),
                  dropOffTime: toHoursAndMinutes(dropOffTime),
                  pickUpLocation,
                  dropOffLocation: effectiveDropOffLocation,
                  vehicleClassId: selectedVehicle?.id ?? 0,
                }}
                cartId={cartId}
                flightNumber={flightNumber}
                onFlightNumberChange={setFlightNumber}
                onInitiated={() => setStep('finalize-payment')}
                minimumDriverAge={selectedVehicle?.minimumDriverAge ?? 0}
                onRestartFromStep1={() => {
                  setSelectedVehicle(null);
                  setSelectedPackageId(null);
                  setSelectedPlanPricing(null);
                  setSelectedExtras({});
                  setYoungDriverForced(false);
                  setStep('date-selection');
                }}
              />

            </div>
            <div className="w-full lg:col-span-2 flex flex-col gap-[1.5625rem] lg:self-start lg:sticky lg:top-[1.5rem]">

              <SummaryCard
                vehicle={selectedVehicle}
                planPricing={selectedPlanPricing}
                taxes={summaryTaxes}
                totalPrice={summaryTotalPrice}
                rentalDays={rentalDays}
                extras={summaryExtras}
                couponCode={couponCode}
                couponStatus={couponStatus}
                couponError={couponError}
                appliedDiscountNames={appliedDiscountNames}
                appliedSavings={appliedSavings}
                onCouponCodeChange={setCouponCode}
                onApplyCoupon={handleApplyCoupon}
                onRemoveCoupon={handleRemoveCoupon}
                pickupLocation={pickUpLocationDetails}
                dropoffLocation={dropOffLocationDetails}
                pickupDate={pickUpDate}
                dropoffDate={dropOffDate}
                pickupTime={pickUpTime}
                dropoffTime={dropOffTime}
                limitedMileage={limitedMileage}
              />

            </div>

          </div>
        )}

        {/* Full-screen "Please Wait" overlay for background API work */}
        <LoadingOverlay show={cartRestorePending || busyCount > 0} />

        {/* Auth modal for the review step's "Create an account or sign in" */}
        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={() => {
            setAuthModalOpen(false);
            setPrefillRefreshKey((key) => key + 1);

            // Claim the guest cart for the freshly-authenticated profile:
            // /api/cart attaches the session's customer to the saved cart.
            if (cartId && selectedVehicle && selectedPackageId) {
              saveCart();
            }

            // Strip the OAuth params after a successful return
            if (searchParams.get('oauth')) {
              const params = new URLSearchParams(searchParams.toString());
              params.delete('oauth');
              params.delete('returnTo');
              router.replace(`?${params.toString()}`, { scroll: false });
            }
          }}
          returnTo={`${pathname}?${searchParams.toString()}`}
        />

        {/* --------------------- STEP: Finalize (Payment) -------------------- */}
        {step == 'finalize-payment' && (
          <div className="flex flex-col lg:grid lg:grid-cols-6 relative gap-[1.5625rem] w-full min-h-[100px]">

            <div className='w-full lg:col-span-4 flex flex-col gap-[1.5625rem]'>
              <ImportantInfo
                pickUpTime={pickUpTime}
                securityDeposit={selectedSecurityDeposit}
              />
              <PaymentSection
                paymentType={paymentType}
                totalPrice={summaryTotalPrice}
                submitting={paymentSubmitting}
                error={paymentError}
                onSelect={setPaymentType}
                onContinue={handleConfirmAndPay}
              />
            </div>
            <div className="w-full lg:col-span-2 flex flex-col gap-[1.5625rem] lg:self-start lg:sticky lg:top-[1.5rem]">

              <SummaryCard
                vehicle={selectedVehicle}
                planPricing={selectedPlanPricing}
                taxes={summaryTaxes}
                totalPrice={summaryTotalPrice}
                rentalDays={rentalDays}
                extras={summaryExtras}
                couponCode={couponCode}
                couponStatus={couponStatus}
                couponError={couponError}
                appliedDiscountNames={appliedDiscountNames}
                appliedSavings={appliedSavings}
                onCouponCodeChange={setCouponCode}
                onApplyCoupon={handleApplyCoupon}
                onRemoveCoupon={handleRemoveCoupon}
                pickupLocation={pickUpLocationDetails}
                dropoffLocation={dropOffLocationDetails}
                pickupDate={pickUpDate}
                dropoffDate={dropOffDate}
                pickupTime={pickUpTime}
                dropoffTime={dropOffTime}
                limitedMileage={limitedMileage}
              />

            </div>

          </div>
        )}

        {/* Pending Booking Notice Modal (when booking exceeds gateway limit) */}
        {mounted && pendingBookingData && createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-gray-100 p-6 md:p-8 flex flex-col items-center text-center gap-5">
              <div className="w-16 h-16 rounded-full bg-[#F4E8F3] text-[#761B6F] flex items-center justify-center">
                <Clock size={32} strokeWidth={2.5} />
              </div>

              <div className="flex flex-col gap-2">
                <h3 className="text-xl md:text-2xl font-bold text-gray-900">
                  Booking Placed as Pending
                </h3>
                {pendingBookingData.bookingNumber && (
                  <div className="inline-flex items-center justify-center gap-2 border border-[#D9D9D9] px-3.5 py-1.5 rounded-full text-sm font-semibold text-[#761B6F] mx-auto">
                    <span>Booking Reference:</span>
                    <span className="font-mono">{pendingBookingData.bookingNumber}</span>
                  </div>
                )}
              </div>

              <p className="text-gray-700 text-sm leading-relaxed border border-[#D9D9D9] rounded-xl p-4 font-medium">
                {pendingBookingData.message}
              </p>

              <div className="flex flex-col sm:flex-row gap-3 w-full mt-2">
                <Link href="/account" className="flex-1">
                  <Button variant="primary" type="button" className="w-full">
                    View My Bookings
                  </Button>
                </Link>
                <Link href="/" className="flex-1">
                  <Button variant="secondary" type="button" className="w-full">
                    Back to Home
                  </Button>
                </Link>
              </div>
            </div>
          </div>,
          document.body
        )}

      </div>
    </div>
  );
}