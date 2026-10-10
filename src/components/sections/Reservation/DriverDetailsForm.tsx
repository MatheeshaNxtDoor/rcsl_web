'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

import Button from '@/components/common/Button';
import DatePicker from '@/components/common/DatePicker';

type ReservationContext = {
  pickUpDate: string;
  dropOffDate: string;
  pickUpTime: string;
  dropOffTime: string;
  pickUpLocation: string;
  dropOffLocation: string;
  vehicleClassId: number;
};

type DriverDetailsFormProps = {
  /** Opens the auth modal (the "Create an account or sign in" bar). */
  onOpenAuth: () => void;
  /** Bump to re-fetch /api/auth/me and re-prefill (e.g. after modal login). */
  refreshKey: number;
  /** Reports prefill fetch state so the parent can show a busy overlay. */
  onLoadingChange?: (loading: boolean) => void;
  /** Reservation criteria passed through to the booking initiation. */
  reservation: ReservationContext;
  /** Saved cart id to bind to the customer profile (when present). */
  cartId: string | null;
  /** Called after a successful booking initiation (advance to payment). */
  onInitiated: () => void;
};

type MeResponse = {
  user?: { id: string; email: string };
  profile?: {
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    phone: string;
  } | null;
  billingAddress?: {
    country: string;
    address: string;
    addressSecondary: string | null;
    city: string;
    state: string;
    zip: string;
    companyName: string | null;
  } | null;
};

const INPUT =
  'h-[2.625rem] w-full min-w-0 rounded-[0.3125rem] border border-[#D9D9D9] bg-white p-[0.625rem] text-base text-[#333] outline-none focus:border-[#761B6F] disabled:bg-[#F5F5F5] disabled:text-[#666] disabled:cursor-not-allowed';

export default function DriverDetailsForm({
  onOpenAuth,
  refreshKey,
  onLoadingChange,
  reservation,
  cartId,
  onInitiated,
}: DriverDetailsFormProps) {
  const t = useTranslations('');

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const [country, setCountry] = useState('');
  const [address, setAddress] = useState('');
  const [addressSecondary, setAddressSecondary] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zip, setZip] = useState('');

  const [isBusinessBooking, setIsBusinessBooking] = useState(false);
  const [companyName, setCompanyName] = useState('');

  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);

  // Logged in AND has a customer profile: identity fields lock to the profile
  const [profileLocked, setProfileLocked] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Prefill from the signed-in customer's profile + billing address
  useEffect(() => {
    let cancelled = false;

    async function prefill() {
      onLoadingChange?.(true);

      try {
        const response = await fetch('/api/auth/me');

        if (!response.ok) return;

        const data: MeResponse = await response.json();

        if (cancelled) return;

        setSignedInEmail(data.user?.email ?? null);

        if (data.user?.email) setEmail(data.user.email);

        if (data.profile) {
          setFirstName(data.profile.firstName ?? '');
          setLastName(data.profile.lastName ?? '');
          setDateOfBirth(data.profile.dateOfBirth ?? '');
          setPhone(data.profile.phone ?? '');
          setProfileLocked(true);
        } else {
          setProfileLocked(false);
        }

        if (data.billingAddress) {
          setCountry(data.billingAddress.country ?? '');
          setAddress(data.billingAddress.address ?? '');
          setAddressSecondary(data.billingAddress.addressSecondary ?? '');
          setCity(data.billingAddress.city ?? '');
          setState(data.billingAddress.state ?? '');
          setZip(data.billingAddress.zip ?? '');

          if (data.billingAddress.companyName) {
            setIsBusinessBooking(true);
            setCompanyName(data.billingAddress.companyName);
          }
        }
      } catch (error) {
        console.error('Could not prefill driver details:', error);
      } finally {
        onLoadingChange?.(false);
      }
    }

    prefill();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  async function handleContinueToPayment() {
    setSubmitError('');

    const missing: string[] = [];

    if (!firstName.trim()) missing.push(t('common.first_name'));
    if (!lastName.trim()) missing.push(t('common.last_name'));
    if (!dateOfBirth) missing.push(t('common.date_of_birth'));
    if (!email.trim()) missing.push(t('common.email'));
    if (!phone.trim()) missing.push(t('common.phone_number'));
    if (!country.trim()) missing.push(t('reservation_page.driver_details.billing_address.country'));
    if (!address.trim()) missing.push(t('reservation_page.driver_details.billing_address.Address'));
    if (!city.trim()) missing.push(t('reservation_page.driver_details.billing_address.city'));
    if (!state.trim()) missing.push(t('reservation_page.driver_details.billing_address.state'));
    if (!zip.trim()) missing.push(t('reservation_page.driver_details.billing_address.zip'));

    if (isBusinessBooking && !companyName.trim()) {
      missing.push(t('reservation_page.driver_details.billing_address.company_name'));
    }

    if (missing.length > 0) {
      setSubmitError(
        `${t('reservation_page.driver_details.missing_fields')}: ${missing.join(', ')}`
      );
      return;
    }

    setSubmitting(true);
    onLoadingChange?.(true);

    try {
      const response = await fetch('/api/booking/initiate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          dateOfBirth,
          email: email.trim(),
          phone: phone.trim(),
          billing: {
            country: country.trim(),
            address: address.trim(),
            addressSecondary: addressSecondary.trim() || null,
            city: city.trim(),
            state: state.trim(),
            zip: zip.trim(),
            companyName: isBusinessBooking ? companyName.trim() : null,
          },
          reservation,
          cartId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Booking initiation failed');
      }

      onInitiated();
    } catch (error) {
      console.error('Continue to payment failed:', error);
      setSubmitError(
        error instanceof Error
          ? error.message
          : t('reservation_page.driver_details.submit_failed')
      );
    } finally {
      setSubmitting(false);
      onLoadingChange?.(false);
    }
  }

  return (
    <div className="flex w-full flex-col gap-[1.5625rem]">
      {/* Account bar */}
      <div className="flex items-center justify-between gap-[1.25rem] rounded-[0.625rem] border border-[#D9D9D9] p-[1.25rem]">
        <p className="!font-medium">
          {signedInEmail
            ? signedInEmail
            : t('reservation_page.driver_details.account_creation_prompt')}
        </p>

        {!signedInEmail && (
          <Button variant="primary" type="button" onClick={onOpenAuth}>
            {t('common.cta_continue')}
          </Button>
        )}
      </div>

      {/* 1. Driver Details */}
      <div className="flex flex-col gap-[1.25rem] rounded-[0.625rem] border border-[#D9D9D9] p-[1.25rem]">
        <h4>1. {t('reservation_page.driver_details.section_title')}</h4>

        <div className="grid grid-cols-2 gap-[1.25rem]">
          <label className="flex flex-col gap-[0.3125rem]">
            <span className="!text-[0.85rem] !font-medium">
              {t('common.first_name')}*
            </span>
            <input
              type="text"
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              disabled={profileLocked}
              autoComplete="given-name"
              className={INPUT}
            />
          </label>

          <label className="flex flex-col gap-[0.3125rem]">
            <span className="!text-[0.85rem] !font-medium">
              {t('common.last_name')}*
            </span>
            <input
              type="text"
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
              disabled={profileLocked}
              autoComplete="family-name"
              className={INPUT}
            />
          </label>

          <label className="flex flex-col gap-[0.3125rem]">
            <span className="!text-[0.85rem] !font-medium">
              {t('common.date_of_birth')}*
            </span>
            <DatePicker
              value={dateOfBirth}
              onChange={setDateOfBirth}
              min="1900-01-01"
              max={new Date().toLocaleDateString('en-CA')}
              disabled={profileLocked}
              className="w-full"
            />
          </label>

          <label className="flex flex-col gap-[0.3125rem]">
            <span className="!text-[0.85rem] !font-medium">
              {t('common.email')}*
            </span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={profileLocked}
              autoComplete="email"
              className={INPUT}
            />
          </label>

          <label className="flex flex-col gap-[0.3125rem]">
            <span className="!text-[0.85rem] !font-medium">
              {t('common.phone_number')}*
            </span>
            <input
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              disabled={profileLocked}
              autoComplete="tel"
              className={INPUT}
            />
          </label>
        </div>

        {/* Billing Address */}
        <h5 className="mt-[0.625rem]">
          {t('reservation_page.driver_details.billing_address.title')}
        </h5>

        <div className="grid grid-cols-2 gap-[1.25rem]">
          <label className="flex flex-col gap-[0.3125rem]">
            <span className="!text-[0.85rem] !font-medium">
              {t('reservation_page.driver_details.billing_address.country')}*
            </span>
            <input
              type="text"
              value={country}
              onChange={(event) => setCountry(event.target.value)}
              autoComplete="country-name"
              className={INPUT}
            />
          </label>

          <label className="flex flex-col gap-[0.3125rem]">
            <span className="!text-[0.85rem] !font-medium">
              {t('reservation_page.driver_details.billing_address.Address')}*
            </span>
            <input
              type="text"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              autoComplete="address-line1"
              className={INPUT}
            />
          </label>

          <label className="flex flex-col gap-[0.3125rem]">
            <span className="!text-[0.85rem] !font-medium">
              {t(
                'reservation_page.driver_details.billing_address.Address_optional'
              )}
            </span>
            <input
              type="text"
              value={addressSecondary}
              onChange={(event) => setAddressSecondary(event.target.value)}
              autoComplete="address-line2"
              className={INPUT}
            />
          </label>

          <label className="flex flex-col gap-[0.3125rem]">
            <span className="!text-[0.85rem] !font-medium">
              {t('reservation_page.driver_details.billing_address.city')}*
            </span>
            <input
              type="text"
              value={city}
              onChange={(event) => setCity(event.target.value)}
              autoComplete="address-level2"
              className={INPUT}
            />
          </label>

          <label className="flex flex-col gap-[0.3125rem]">
            <span className="!text-[0.85rem] !font-medium">
              {t('reservation_page.driver_details.billing_address.state')}*
            </span>
            <input
              type="text"
              value={state}
              onChange={(event) => setState(event.target.value)}
              autoComplete="address-level1"
              className={INPUT}
            />
          </label>

          <label className="flex flex-col gap-[0.3125rem]">
            <span className="!text-[0.85rem] !font-medium">
              {t('reservation_page.driver_details.billing_address.zip')}*
            </span>
            <input
              type="text"
              value={zip}
              onChange={(event) => setZip(event.target.value)}
              autoComplete="postal-code"
              className={INPUT}
            />
          </label>
        </div>

        {/* Business booking */}
        <div className="flex flex-col gap-[0.625rem]">
          <p className="!text-[0.85rem] !font-medium">
            {t(
              'reservation_page.driver_details.billing_address.business_booking_prompt.title'
            )}
          </p>

          <div className="flex items-center gap-[1.25rem]">
            <label className="flex items-center gap-[0.3125rem] cursor-pointer">
              <input
                type="radio"
                name="business_booking"
                checked={isBusinessBooking}
                onChange={() => setIsBusinessBooking(true)}
              />
              {t(
                'reservation_page.driver_details.billing_address.business_booking_prompt.yes'
              )}
            </label>

            <label className="flex items-center gap-[0.3125rem] cursor-pointer">
              <input
                type="radio"
                name="business_booking"
                checked={!isBusinessBooking}
                onChange={() => setIsBusinessBooking(false)}
              />
              {t(
                'reservation_page.driver_details.billing_address.business_booking_prompt.no'
              )}
            </label>
          </div>
        </div>

        {isBusinessBooking && (
          <label className="flex flex-col gap-[0.3125rem]">
            <span className="!text-[0.85rem] !font-medium">
              {t('reservation_page.driver_details.billing_address.company_name')}
              *
            </span>
            <input
              type="text"
              value={companyName}
              onChange={(event) => setCompanyName(event.target.value)}
              autoComplete="organization"
              className={INPUT}
            />
          </label>
        )}
      </div>

      {/* Continue to Payment */}
      <div className="flex flex-col gap-[0.625rem]">
        <div className="flex flex-row gap-[1.5625rem] items-center">
          <div className="w-full bg-[#D9D9D9] h-[1px]"></div>
          <Button
            variant="primary"
            type="button"
            disabled={submitting}
            onClick={handleContinueToPayment}
            className={submitting ? 'opacity-50 cursor-not-allowed' : ''}
          >
            {submitting
              ? t('common.please_wait')
              : t('reservation_page.cta_continue_to_payment')}
          </Button>
        </div>

        {submitError && (
          <p className="!text-[0.85rem] text-[#8B0000] text-right">
            {submitError}
          </p>
        )}
      </div>

    </div>
  );
}
