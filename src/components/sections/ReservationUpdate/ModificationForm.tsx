'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { CalendarCheck, MapPin } from 'lucide-react';
import type { FleetLocation } from '@/lib/hq-api/location-fetcher';
import Button from "@/components/common/Button";

type ModificationEngineInitialValues = {
  pickupLocation?: string;
  dropoffLocation?: string;
  sameReturnLocation?: boolean;
  pickupDate?: string;
  dropoffDate?: string;
  pickupTime?: string;
  dropoffTime?: string;
  age?: string;
  country?: string;
};

type ModificationEngineProps = {
  bookingId: string;
  locations: FleetLocation[];
  initialValues?: ModificationEngineInitialValues;
};

const FIELD_HEIGHT = 'h-12';
const FIELD_SHELL = `flex ${FIELD_HEIGHT} min-w-0 items-center rounded-[0.3125rem] border border-[#D9D9D9] bg-white`;
const NATIVE_INPUT =
  'h-full min-w-0 flex-1 cursor-pointer appearance-none bg-transparent text-base text-[#666] outline-none';

const ageOptions = [
  { label: "18", value: "18" },
  { label: "19", value: "19" },
  { label: "20", value: "20" },
  { label: "21", value: "21" },
  { label: "22", value: "22" },
  { label: "23", value: "23" },
  { label: "24", value: "24" },
  { label: "25", value: "25" },
  { label: "26+", value: "26" },
];

const countryOptions = [
  { label: "Sri Lanka", value: "sri-lanka" },
  { label: "India", value: "india" },
  { label: "Australia", value: "australia" },
  { label: "United Kingdom", value: "uk" },
];

/**
 * Same date/location form as the reservation flow, but the search
 * submits to the booking modification page so the flow picks the new
 * criteria up from the URL query.
 */
export default function ModificationEngine({ bookingId, locations, initialValues }: ModificationEngineProps) {
  const [age, setAge] = useState(initialValues?.age ?? "21");
  const [country, setCountry] = useState(initialValues?.country ?? "sri-lanka");
  const router = useRouter();
  const t = useTranslations('reservation_page.reservation_widget');

  const [pickupLocation, setPickupLocation] = useState(
    initialValues?.pickupLocation ?? ''
  );
  const [dropoffLocation, setDropoffLocation] = useState(
    initialValues?.dropoffLocation ?? ''
  );
  const [sameReturnLocation, setSameReturnLocation] = useState(
    initialValues?.sameReturnLocation ?? true
  );

  const [pickupDate, setPickupDate] = useState(initialValues?.pickupDate ?? '');
  const [dropoffDate, setDropoffDate] = useState(
    initialValues?.dropoffDate ?? ''
  );
  const [pickupTime, setPickupTime] = useState(initialValues?.pickupTime ?? '');
  const [dropoffTime, setDropoffTime] = useState(
    initialValues?.dropoffTime ?? ''
  );

  function handlePickupChange(value: string) {
    setPickupLocation(value);
    if (sameReturnLocation) {
      setDropoffLocation(value);
    }
  }

  function handleSameReturnLocationChange(checked: boolean) {
    setSameReturnLocation(checked);
    if (checked) {
      setDropoffLocation(pickupLocation);
    }
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      !pickupLocation ||
      !pickupDate ||
      !dropoffDate ||
      !pickupTime ||
      !dropoffTime ||
      !age ||
      !country
    ) {
      return;
    }

    if (!sameReturnLocation && !dropoffLocation) {
      return;
    }

    const params = new URLSearchParams();

    params.set('pick_up_location', pickupLocation);
    params.set('same_return_location', String(sameReturnLocation));

    if (!sameReturnLocation) {
      params.set('drop_off_location', dropoffLocation);
    }

    params.set('pick_up_date', pickupDate);
    params.set('drop_off_date', dropoffDate);
    params.set('driver_age', age);
    params.set('driver_live_in_country', country);

    params.set(
      'pick_up_time',
      pickupTime.includes(':') ? `${pickupTime}:00` : pickupTime,
    );

    params.set(
      'drop_off_time',
      dropoffTime.includes(':') ? `${dropoffTime}:00` : dropoffTime,
    );

    router.push(`/account/booking/${bookingId}/modify?${params.toString()}`);
  }

  return (
    <form
      onSubmit={handleSearch}
      className="relative flex w-full max-w-[80rem] flex-col gap-[1.5625rem] rounded-[0.625rem] bg-white p-[2.1875rem] border border-[#D9D9D9]"
    >
      <div className="flex w-full flex-col gap-[0.625rem] lg:flex-row lg:items-stretch">
        <div className="flex min-w-0 flex-[1.35] flex-col justify-between gap-[0.625rem]">
          <div className="flex items-center justify-between gap-3">
            <p className="!font-medium">
              {t('reservation_form.pickup_and_dropoff_location.title')}
            </p>

            <label className="flex shrink-0 items-center text-sm">
              <input
                type="checkbox"
                className="mr-[0.625rem]"
                checked={sameReturnLocation}
                onChange={(event) =>
                  handleSameReturnLocationChange(event.target.checked)
                }
              />
              {t(
                'reservation_form.pickup_and_dropoff_location.same_return_location',
              )}
            </label>
          </div>

          <div className="flex w-full min-w-0 gap-[0.625rem]">
            <LocationSelect
              value={pickupLocation}
              locations={locations}
              placeholder={t(
                'reservation_form.pickup_and_dropoff_location.select_location',
              )}
              onChange={handlePickupChange}
            />

            {!sameReturnLocation && (
              <LocationSelect
                value={dropoffLocation}
                locations={locations}
                placeholder={t(
                  'reservation_form.pickup_and_dropoff_location.select_location',
                )}
                onChange={setDropoffLocation}
              />
            )}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-[0.625rem]">
          <p className="!font-medium">
            {t('reservation_form.pick_up_and_drop_off_time.pick_up')}
          </p>

          <DateTimeField
            date={pickupDate}
            time={pickupTime}
            onDateChange={setPickupDate}
            onTimeChange={setPickupTime}
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-[0.625rem]">
          <p className="!font-medium">
            {t('reservation_form.pick_up_and_drop_off_time.drop_off')}
          </p>

          <DateTimeField
            date={dropoffDate}
            time={dropoffTime}
            minDate={pickupDate}
            onDateChange={setDropoffDate}
            onTimeChange={setDropoffTime}
          />
        </div>
      </div>

      <div className="relative flex flex-row items-center justify-between w-full">
        <div className="relative flex flex-row items-center gap-[1.625rem] z-10">
          <NativeSelect
            label="I am"
            value={age}
            options={ageOptions}
            onChange={setAge}
          />

          <NativeSelect
            label="I live in"
            value={country}
            options={countryOptions}
            onChange={setCountry}
          />
        </div>
        <Button variant="primary" type="submit">{t('reservation_form.search_button')}</Button>
      </div>
    </form>
  );
}

function NativeSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { label: string; value: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex min-w-0 flex-1 items-center gap-1 text-base text-[#666]">
      <span className="shrink-0">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
        required
        className="min-w-0 cursor-pointer appearance-auto border-0 bg-transparent p-0 text-base font-semibold text-[#333] outline-none"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function LocationSelect({
  value,
  locations,
  placeholder,
  onChange,
}: {
  value: string;
  locations: FleetLocation[];
  placeholder: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className={`${FIELD_SHELL} min-w-0 flex-1 px-4`}>
      <MapPin
        size={22}
        strokeWidth={1.5}
        className="mr-3 shrink-0 text-[#761B6F]"
      />
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={NATIVE_INPUT}
        required
      >
        <option value="">{placeholder}</option>
        {locations.map((location) => (
          <option key={location.id} value={location.id}>
            {location.name}
          </option>
        ))}
      </select>
    </div>
  );
}

function DateTimeField({
  date,
  time,
  minDate,
  onDateChange,
  onTimeChange,
}: {
  date: string;
  time: string;
  minDate?: string;
  onDateChange: (value: string) => void;
  onTimeChange: (value: string) => void;
}) {
  const tomorrowDate = getDateAfterDays(8);
  return (
    <div className={`${FIELD_SHELL} w-full overflow-hidden`}>
      <div className="flex h-full shrink-0 items-center px-4">
        <CalendarCheck
          size={22}
          strokeWidth={1.5}
          className="text-[#761B6F]"
        />
      </div>

      <div className="flex h-full min-w-0 flex-1 items-center border-r border-[#D9D9D9] px-4">
        <input
          type="date"
          value={date}
          min={minDate || tomorrowDate}
          onChange={(event) => onDateChange(event.target.value)}
          required
          className={NATIVE_INPUT}
        />
      </div>

      <div className="flex h-full w-[8rem] shrink-0 items-center px-4">
        <input
          type="time"
          value={time}
          onChange={(event) => onTimeChange(event.target.value)}
          required
          className={NATIVE_INPUT}
        />
      </div>
    </div>
  );

  function getDateAfterDays(days: number) {
    const date = new Date();
    date.setDate(date.getDate() + days);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }
}
