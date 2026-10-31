'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';

import Button from '@/components/common/Button';
import DatePicker from '@/components/common/DatePicker';
import { COUNTRIES, flagUrl } from '@/lib/countries';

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
  /** Flight number value and change callback. */
  flightNumber?: string;
  onFlightNumberChange?: (flightNumber: string) => void;
  /** Called after a successful booking initiation (advance to payment). */
  onInitiated: () => void;
  /** Vehicle's minimum driver age — used for DOB mismatch validation. */
  minimumDriverAge?: number;
  /** Navigate back to date selection on age mismatch confirmation. */
  onRestartFromStep1?: () => void;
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
  flightNumber: initialFlightNumber,
  onFlightNumberChange,
  onInitiated,
  minimumDriverAge = 0,
  onRestartFromStep1,
}: DriverDetailsFormProps) {
  const t = useTranslations('');

  const [flightNumber, setFlightNumber] = useState(initialFlightNumber ?? '');

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const [phoneCountryIso, setPhoneCountryIso] = useState('lk');
  const [phoneCountryPickerOpen, setPhoneCountryPickerOpen] = useState(false);
  const [phoneCountryQuery, setPhoneCountryQuery] = useState('');
  const phoneCountryPickerRef = useRef<HTMLDivElement>(null);

  const [residenceCountryCode, setResidenceCountryCode] = useState('');
  const [residencePickerOpen, setResidencePickerOpen] = useState(false);
  const [residenceQuery, setResidenceQuery] = useState('');
  const residencePickerRef = useRef<HTMLDivElement>(null);

  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);

  useEffect(() => {
    if (initialFlightNumber !== undefined) {
      setFlightNumber(initialFlightNumber);
    }
  }, [initialFlightNumber]);

  // Logged in AND has a customer profile: identity fields lock to the profile
  const [profileLocked, setProfileLocked] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  // Age mismatch modal: shown when guest DOB doesn't satisfy minimumDriverAge
  const [ageCheckModalOpen, setAgeCheckModalOpen] = useState(false);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        phoneCountryPickerRef.current &&
        !phoneCountryPickerRef.current.contains(event.target as Node)
      ) {
        setPhoneCountryPickerOpen(false);
      }
      if (
        residencePickerRef.current &&
        !residencePickerRef.current.contains(event.target as Node)
      ) {
        setResidencePickerOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedPhoneCountry =
    COUNTRIES.find((country) => country.code === phoneCountryIso) ??
    COUNTRIES[0];

  const normalizedPhoneQuery = phoneCountryQuery.trim().toLowerCase();
  const filteredPhoneCountries = normalizedPhoneQuery
    ? COUNTRIES.filter(
        (country) =>
          country.name.toLowerCase().includes(normalizedPhoneQuery) ||
          country.dial.includes(normalizedPhoneQuery) ||
          country.code.includes(normalizedPhoneQuery)
      )
    : COUNTRIES;

  const selectedResidenceCountry =
    COUNTRIES.find((country) => country.code === residenceCountryCode) ?? null;

  const normalizedResidenceQuery = residenceQuery.trim().toLowerCase();
  const filteredResidenceCountries = normalizedResidenceQuery
    ? COUNTRIES.filter(
        (country) =>
          country.name.toLowerCase().includes(normalizedResidenceQuery) ||
          country.dial.includes(normalizedResidenceQuery) ||
          country.code.includes(normalizedResidenceQuery)
      )
    : COUNTRIES;

  // Prefill from the signed-in customer's profile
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

          const rawPhone = data.profile.phone ?? '';
          if (rawPhone) {
            const sortedCountries = [...COUNTRIES].sort(
              (a, b) => b.dial.length - a.dial.length
            );
            const matched = sortedCountries.find((c) =>
              rawPhone.startsWith(c.dial)
            );
            if (matched) {
              setPhoneCountryIso(matched.code);
              setPhone(rawPhone.slice(matched.dial.length));
            } else {
              setPhone(rawPhone);
            }
          }

          setProfileLocked(true);
        } else {
          setProfileLocked(false);
        }

        if (data.billingAddress?.country) {
          const match = COUNTRIES.find(
            (c) =>
              c.name.toLowerCase() ===
                data.billingAddress!.country.toLowerCase() ||
              c.code.toLowerCase() === data.billingAddress!.country.toLowerCase()
          );
          if (match) {
            setResidenceCountryCode(match.code);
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
    if (!residenceCountryCode) missing.push(t('common.country_of_residence'));

    if (missing.length > 0) {
      setSubmitError(
        `${t('reservation_page.driver_details.missing_fields')}: ${missing.join(', ')}`
      );
      return;
    }

    // For guest users (no profile lock), validate actual age from DOB against
    // the vehicle's minimum driver age requirement.
    if (!profileLocked && minimumDriverAge > 0 && dateOfBirth) {
      const today = new Date();
      const dob = new Date(dateOfBirth);
      let actualAge = today.getFullYear() - dob.getFullYear();
      const monthDiff = today.getMonth() - dob.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
        actualAge -= 1;
      }
      if (actualAge < minimumDriverAge) {
        setAgeCheckModalOpen(true);
        return;
      }
    }

    const fullPhone = phone.trim().startsWith('+')
      ? phone.trim()
      : `${selectedPhoneCountry.dial}${phone.trim()}`;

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
          phone: fullPhone,
          country: selectedResidenceCountry?.name ?? '',
          flightNumber: flightNumber.trim() || null,
          billing: null,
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
    <>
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-[1.25rem]">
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
              disabled={Boolean(signedInEmail)}
              autoComplete="email"
              className={INPUT}
            />
          </label>

          <div className="flex flex-col gap-[0.3125rem]">
            <span className="!text-[0.85rem] !font-medium">
              {t('common.phone_number')}*
            </span>
            <div className="flex flex-row gap-[0.625rem] w-full">
              <div className="relative shrink-0" ref={phoneCountryPickerRef}>
                <button
                  type="button"
                  disabled={profileLocked}
                  onClick={() => {
                    setPhoneCountryPickerOpen((open) => !open);
                    setPhoneCountryQuery('');
                  }}
                  aria-haspopup="listbox"
                  aria-expanded={phoneCountryPickerOpen}
                  className="flex items-center gap-[0.375rem] h-[2.625rem] px-[0.625rem] rounded-[0.3125rem] border border-[#D9D9D9] bg-white disabled:bg-[#F5F5F5] disabled:cursor-not-allowed"
                >
                  <img
                    src={flagUrl(selectedPhoneCountry.code, 40)}
                    srcSet={`${flagUrl(selectedPhoneCountry.code, 80)} 2x`}
                    alt={selectedPhoneCountry.name}
                    className="w-[1.25rem] h-[0.9375rem] object-cover rounded-[0.125rem]"
                  />
                  <span className="text-black">{selectedPhoneCountry.dial}</span>
                  <svg
                    viewBox="0 0 12 12"
                    fill="none"
                    className={`w-[0.75rem] h-[0.75rem] text-black transition-transform ${
                      phoneCountryPickerOpen ? 'rotate-180' : ''
                    }`}
                  >
                    <path
                      d="M2.5 4.5L6 8L9.5 4.5"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                {phoneCountryPickerOpen && (
                  <div
                    role="listbox"
                    className="absolute left-0 z-20 mt-[0.25rem] w-[16rem] max-h-[15rem] overflow-y-auto rounded-[0.3125rem] border border-[#D9D9D9] bg-white shadow-[0_0.5rem_1.5rem_rgba(0,0,0,0.12)]"
                  >
                    <div className="sticky top-0 bg-white p-[0.5rem] border-b border-[#D9D9D9]">
                      <input
                        type="text"
                        value={phoneCountryQuery}
                        onChange={(event) =>
                          setPhoneCountryQuery(event.target.value)
                        }
                        placeholder={t('common.search_country')}
                        className="w-full h-[2.25rem] px-[0.625rem] rounded-[0.3125rem] border border-[#D9D9D9] outline-none"
                      />
                    </div>
                    {filteredPhoneCountries.length === 0 && (
                      <p className="px-[0.75rem] py-[0.75rem] text-black opacity-60">
                        {t('common.no_countries_found')}
                      </p>
                    )}
                    {filteredPhoneCountries.map((country) => (
                      <button
                        key={country.code}
                        type="button"
                        role="option"
                        aria-selected={country.code === phoneCountryIso}
                        onClick={() => {
                          setPhoneCountryIso(country.code);
                          setPhoneCountryPickerOpen(false);
                          setPhoneCountryQuery('');
                        }}
                        className={`flex w-full items-center gap-[0.625rem] px-[0.75rem] py-[0.5rem] text-left hover:bg-[#F5F5F5] ${
                          country.code === phoneCountryIso
                            ? 'bg-[#F0F0F0]'
                            : 'bg-white'
                        }`}
                      >
                        <img
                          src={flagUrl(country.code, 40)}
                          srcSet={`${flagUrl(country.code, 80)} 2x`}
                          alt={country.name}
                          loading="lazy"
                          className="w-[1.25rem] h-[0.9375rem] object-cover rounded-[0.125rem]"
                        />
                        <span className="flex-1 text-black text-sm">
                          {country.name}
                        </span>
                        <span className="text-black opacity-60 text-sm">
                          {country.dial}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <input
                type="tel"
                value={phone}
                onChange={(event) =>
                  setPhone(event.target.value.replace(/[^\d]/g, ''))
                }
                disabled={profileLocked}
                autoComplete="tel-national"
                className={INPUT}
              />
            </div>
          </div>

          <div className="flex flex-col gap-[0.3125rem]">
            <span className="!text-[0.85rem] !font-medium">
              {t('common.country_of_residence')}*
            </span>
            <div className="relative w-full" ref={residencePickerRef}>
              <button
                type="button"
                onClick={() => {
                  setResidencePickerOpen((open) => !open);
                  setResidenceQuery('');
                }}
                aria-haspopup="listbox"
                aria-expanded={residencePickerOpen}
                className={`flex items-center justify-between ${INPUT} cursor-pointer text-left`}
              >
                {selectedResidenceCountry ? (
                  <span className="flex items-center gap-[0.5rem] truncate">
                    <img
                      src={flagUrl(selectedResidenceCountry.code, 40)}
                      srcSet={`${flagUrl(selectedResidenceCountry.code, 80)} 2x`}
                      alt={selectedResidenceCountry.name}
                      className="w-[1.25rem] h-[0.9375rem] object-cover rounded-[0.125rem] shrink-0"
                    />
                    <span className="truncate text-[#333]">
                      {selectedResidenceCountry.name}
                    </span>
                  </span>
                ) : (
                  <span className="text-[#999]">
                    {t('common.select_country')}
                  </span>
                )}
                <svg
                  viewBox="0 0 12 12"
                  fill="none"
                  className={`w-[0.75rem] h-[0.75rem] text-[#666] shrink-0 transition-transform ${
                    residencePickerOpen ? 'rotate-180' : ''
                  }`}
                >
                  <path
                    d="M2.5 4.5L6 8L9.5 4.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {residencePickerOpen && (
                <div
                  role="listbox"
                  className="absolute left-0 right-0 z-20 mt-[0.25rem] max-h-[15rem] overflow-y-auto rounded-[0.3125rem] border border-[#D9D9D9] bg-white shadow-[0_0.5rem_1.5rem_rgba(0,0,0,0.12)]"
                >
                  <div className="sticky top-0 bg-white p-[0.5rem] border-b border-[#D9D9D9]">
                    <input
                      type="text"
                      value={residenceQuery}
                      onChange={(event) =>
                        setResidenceQuery(event.target.value)
                      }
                      placeholder={t('common.search_country')}
                      className="w-full h-[2.25rem] px-[0.625rem] rounded-[0.3125rem] border border-[#D9D9D9] outline-none"
                    />
                  </div>
                  {filteredResidenceCountries.length === 0 && (
                    <p className="px-[0.75rem] py-[0.75rem] text-black opacity-60">
                      {t('common.no_countries_found')}
                    </p>
                  )}
                  {filteredResidenceCountries.map((country) => (
                    <button
                      key={country.code}
                      type="button"
                      role="option"
                      aria-selected={country.code === residenceCountryCode}
                      onClick={() => {
                        setResidenceCountryCode(country.code);
                        setResidencePickerOpen(false);
                        setResidenceQuery('');
                      }}
                      className={`flex w-full items-center gap-[0.625rem] px-[0.75rem] py-[0.5rem] text-left hover:bg-[#F5F5F5] ${
                        country.code === residenceCountryCode
                          ? 'bg-[#F0F0F0]'
                          : 'bg-white'
                      }`}
                    >
                      <img
                        src={flagUrl(country.code, 40)}
                        srcSet={`${flagUrl(country.code, 80)} 2x`}
                        alt={country.name}
                        loading="lazy"
                        className="w-[1.25rem] h-[0.9375rem] object-cover rounded-[0.125rem]"
                      />
                      <span className="flex-1 text-black text-sm">
                        {country.name}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* Travelling By Plane? */}
      <div className="flex flex-col gap-[1.25rem] rounded-[0.625rem] border border-[#D9D9D9] p-[1.25rem]">
        <div className="flex flex-col gap-[0.25rem]">
          <h4>{t('reservation_page.driver_details.travelling_by_plane')}</h4>
          <p className="!text-[0.875rem] text-[#6B6B6B]">
            {t('reservation_page.driver_details.travelling_by_plane_desc')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-[1.25rem]">
          <label className="flex flex-col gap-[0.3125rem]">
            <span className="!text-[0.85rem] !font-medium">
              {t('reservation_page.driver_details.flight_number')}
            </span>
            <input
              type="text"
              value={flightNumber}
              onChange={(event) => {
                setFlightNumber(event.target.value);
                onFlightNumberChange?.(event.target.value);
              }}
              placeholder={t('reservation_page.driver_details.flight_number_placeholder')}
              className={INPUT}
            />
          </label>
        </div>
      </div>

      {/* Continue to Payment */}
      <div className="flex flex-col gap-[0.625rem]">
        <div className="flex flex-col sm:flex-row gap-4 sm:gap-[1.5625rem] items-center justify-end">
          <div className="hidden sm:block w-full bg-[#D9D9D9] h-[1px]"></div>
          <Button
            variant="primary"
            type="button"
            disabled={submitting}
            onClick={handleContinueToPayment}
            className={`w-full sm:w-auto shrink-0 ${submitting ? 'opacity-50 cursor-not-allowed' : ''}`}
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

      {/* Age mismatch modal */}
      {ageCheckModalOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setAgeCheckModalOpen(false)}
          />
          <div className="relative z-10 flex w-full max-w-[26rem] flex-col gap-4 rounded-xl bg-white p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 shrink-0 text-amber-500">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
                  <path fillRule="evenodd" d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003ZM12 8.25a.75.75 0 0 1 .75.75v3.75a.75.75 0 0 1-1.5 0V9a.75.75 0 0 1 .75-.75Zm0 8.25a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Z" clipRule="evenodd" />
                </svg>
              </span>
              <div>
                <h4 className="mb-1 font-semibold text-gray-900">Age Verification Failed</h4>
                <p className="text-sm text-gray-600">
                  Your birthdate does not match with the age you provided. Please restart from Step 2.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setAgeCheckModalOpen(false)}
                className="rounded-md border border-gray-200 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setAgeCheckModalOpen(false);
                  onRestartFromStep1?.();
                }}
                className="rounded-md bg-[#761B6F] px-4 py-2 text-sm font-medium text-white hover:bg-[#601B59] transition-colors cursor-pointer"
              >
                Restart from Step 1
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
