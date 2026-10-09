'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

import Button from '@/components/common/Button';
import DatePicker from '@/components/common/DatePicker';

type DriverDetailsFormProps = {
  /** Opens the auth modal (the "Create an account or sign in" bar). */
  onOpenAuth: () => void;
  /** Bump to re-fetch /api/auth/me and re-prefill (e.g. after modal login). */
  refreshKey: number;
  /** Reports prefill fetch state so the parent can show a busy overlay. */
  onLoadingChange?: (loading: boolean) => void;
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
  'h-[2.625rem] w-full min-w-0 rounded-[0.3125rem] border border-[#D9D9D9] bg-white p-[0.625rem] text-base text-[#333] outline-none focus:border-[#761B6F]';

export default function DriverDetailsForm({
  onOpenAuth,
  refreshKey,
  onLoadingChange,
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

      {/* Continue to Payment — not wired yet */}
      <div className="flex justify-end border-t border-[#D9D9D9] pt-[1.25rem]">
        <Button variant="primary" type="button">
          {t('reservation_page.cta_continue_to_payment')}
        </Button>
      </div>

      {/* 2. How you pay (next section, content comes later) */}
      <h4>2. {t('reservation_page.how_you_pay.title')}</h4>
    </div>
  );
}
