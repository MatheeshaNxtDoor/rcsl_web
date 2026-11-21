'use client';

import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { Check, CarFront, MapPin, CalendarDays, CreditCard } from 'lucide-react';

import Button from '@/components/common/Button';
import LoadingOverlay from '@/components/common/LoadingOverlay';
import { formatPrice } from '@/lib/format-price';
import { trackBookingConfirmed } from '@/lib/analytics';
import type { FleetLocation } from '@/lib/hq-api/location-fetcher';

type BookingStatus = {
  paid: boolean;
  bookingNumber: string | null;
  paymentType: 'full' | 'partial';
  amount: string;
  currency: string;
  customerEmail: string | null;
  cart: {
    pickUpDate: string;
    returnDate: string;
    pickUpTime: string;
    returnTime: string;
    pickUpLocation: number;
    returnLocation: number;
    vehicleClassId: number;
  };
};

export default function ConfirmedPage() {
  const t = useTranslations('');
  const searchParams = useSearchParams();
  const cartId = searchParams.get('cart');

  const [status, setStatus] = useState<BookingStatus | null>(null);
  const [error, setError] = useState('');
  const [vehicleName, setVehicleName] = useState('');
  const [locationName, setLocationName] = useState('');
  const hasTrackedBookingRef = useRef(false);

  // Load the booking status, then resolve vehicle + location names
  useEffect(() => {
    if (!cartId) {
      setError('missing-cart');
      return;
    }

    let cancelled = false;

    async function loadStatus() {
      try {
        const response = await fetch(`/api/booking/status?cart=${cartId}`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Booking status check failed');
        }

        if (cancelled) return;

        setStatus(data);

        if (data.paid && !hasTrackedBookingRef.current) {
          hasTrackedBookingRef.current = true;
          trackBookingConfirmed({
            bookingNumber: data.bookingNumber,
            amount: data.amount,
            currency: data.currency,
            paymentType: data.paymentType,
            status: 'paid',
          });
        }

        // Resolve the vehicle name (best effort)
        fetch('/api/vehicles', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pick_up_date: data.cart.pickUpDate,
            drop_off_date: data.cart.returnDate,
            pick_up_time: data.cart.pickUpTime,
            drop_off_time: data.cart.returnTime,
            pick_up_location: String(data.cart.pickUpLocation),
            drop_off_location: String(data.cart.returnLocation),
          }),
        })
          .then((res) => res.json())
          .then((vehiclesData) => {
            if (cancelled) return;

            const match = (vehiclesData.vehicles ?? []).find(
              (vehicle: { id: number; name: string }) =>
                vehicle.id === Number(data.cart.vehicleClassId)
            );

            if (match) setVehicleName(match.name);
          })
          .catch(() => undefined);

        // Resolve the pick-up location name (best effort)
        fetch('/api/locations')
          .then((res) => res.json())
          .then((locationsData) => {
            if (cancelled) return;

            const match = (locationsData.locations ?? []).find(
              (location: FleetLocation) =>
                Number(location.id) === Number(data.cart.pickUpLocation)
            );

            if (match) setLocationName(match.name);
          })
          .catch(() => undefined);
      } catch (err) {
        console.error(err);
        if (!cancelled) setError('failed');
      }
    }

    loadStatus();

    return () => {
      cancelled = true;
    };
  }, [cartId]);

  const isLoading = !status && !error;

  return (
    <div className="section relative">
      <LoadingOverlay show={isLoading} />

      <div className="content-wrapper relative z-10 flex flex-col items-center justify-center py-[3.125rem]">
        <div className="w-full max-w-[40rem] flex flex-col items-center gap-[1.5625rem] rounded-[0.625rem] border border-[#D9D9D9] p-[2.5rem]">
          {error || (status && !status.paid) ? (
            /* ------------------------- Failed state ----------------------- */
            <>
              <h2 className="text-center">
                {t('booking_status_page.booking_failed.title')}
              </h2>
              <p className="text-center text-[#666]">
                {t('booking_status_page.booking_failed.description')}
              </p>

              <Link href="/" className="w-full">
                <Button variant="secondary" type="button" className="w-full">
                  {t('booking_status_page.booking_failed.cta_back_to_home')}
                </Button>
              </Link>
            </>
          ) : status ? (
            /* ------------------------ Confirmed state --------------------- */
            <>
              <div className="flex h-[5rem] w-[5rem] items-center justify-center rounded-full bg-[#601B59]">
                <Check size={44} strokeWidth={3} className="text-white" />
              </div>

              <h2 className="text-center">
                {t('booking_status_page.booking_confirmed.title')}
              </h2>

              <div className="flex flex-col items-center gap-[0.3125rem]">
                <p className="text-center text-[#666]">
                  {t('booking_status_page.booking_confirmed.description')}
                </p>
                {status.customerEmail && (
                  <p className="text-center !text-[0.85rem] text-[#6B6B6B]">
                    {t(
                      'booking_status_page.booking_confirmed.confirmation_email_sent',
                      { email: status.customerEmail }
                    )}
                  </p>
                )}
              </div>

              {status.bookingNumber && (
                <div className="flex w-full items-center justify-between rounded-[0.625rem] border border-[#E3D3E8] bg-[#F7F1F8] p-[1.25rem]">
                  <p className="!font-medium">
                    {t(
                      'booking_status_page.booking_confirmed.booking_reference.title'
                    )}
                  </p>
                  <p className="!font-semibold text-[#601B59]">
                    {status.bookingNumber}
                  </p>
                </div>
              )}

              <div className="flex w-full flex-col gap-[0.9375rem]">
                <h4>{t('booking_status_page.booking_confirmed.booking_details')}</h4>

                <div className="flex flex-col gap-[0.625rem]">
                  {vehicleName && (
                    <div className="flex items-center gap-[0.625rem]">
                      <CarFront size={18} className="text-[#761B6F]" />
                      <p>{vehicleName}</p>
                    </div>
                  )}

                  {locationName && (
                    <div className="flex items-center gap-[0.625rem]">
                      <MapPin size={18} className="text-[#761B6F]" />
                      <p>{locationName}</p>
                    </div>
                  )}

                  <div className="flex items-center gap-[0.625rem]">
                    <CalendarDays size={18} className="text-[#761B6F]" />
                    <p>
                      {status.cart.pickUpDate}, {status.cart.pickUpTime}
                      {'  →  '}
                      {status.cart.returnDate}, {status.cart.returnTime}
                    </p>
                  </div>

                  <div className="flex items-center gap-[0.625rem]">
                    <CreditCard size={18} className="text-[#761B6F]" />
                    <p className="!font-medium">
                      {status.paymentType === 'partial'
                        ? t('booking_status_page.booking_confirmed.paid_half')
                        : t('booking_status_page.booking_confirmed.paid_full')}{' '}
                      <span className="uppercase">{status.currency}</span>{' '}
                      {formatPrice(status.amount)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex w-full gap-[1.25rem]">
                <Link href="/account" className="flex-1">
                  <Button variant="primary" type="button" className="w-full">
                    {t(
                      'booking_status_page.booking_confirmed.cta_view_booking_details'
                    )}
                  </Button>
                </Link>

                <Link href="/" className="flex-1">
                  <Button variant="secondary" type="button" className="w-full">
                    {t('booking_status_page.booking_confirmed.cta_back_to_home')}
                  </Button>
                </Link>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
