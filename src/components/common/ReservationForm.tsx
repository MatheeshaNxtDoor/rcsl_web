'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  ArrowLeft,
  ArrowRight,
  BuildingComplex,
  CalendarCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MapPin,
  PlaneTakeoff,
  Search,
  X,
} from 'lucide-react';
import type { FleetLocation } from '@/lib/hq-api/location-fetcher';
import Button from "@/components/common/Button";
import { trackSearchVehicles } from '@/lib/analytics';

type ReservationEngineInitialValues = {
  pickupLocation?: string;
  dropoffLocation?: string;
  sameReturnLocation?: boolean;
  pickupDate?: string;
  dropoffDate?: string;
  pickupTime?: string;
  dropoffTime?: string;
  age?: string;
  country?: string;
  limitedMileage?: boolean;
};

type ReservationEngineProps = {
  locations: FleetLocation[];
  initialValues?: ReservationEngineInitialValues;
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

const mileageOptions = [
  { label: "Unlimited Mileage", value: "false" },
  { label: "Limited Mileage", value: "true" },
]

const countryOptions = [
  { label: "Sri Lanka", value: "sri-lanka" },
  { label: "Afghanistan", value: "afghanistan" },
  { label: "Albania", value: "albania" },
  { label: "Algeria", value: "algeria" },
  { label: "Andorra", value: "andorra" },
  { label: "Angola", value: "angola" },
  { label: "Antigua and Barbuda", value: "antigua-and-barbuda" },
  { label: "Argentina", value: "argentina" },
  { label: "Armenia", value: "armenia" },
  { label: "Australia", value: "australia" },
  { label: "Austria", value: "austria" },
  { label: "Azerbaijan", value: "azerbaijan" },
  { label: "Bahamas", value: "bahamas" },
  { label: "Bahrain", value: "bahrain" },
  { label: "Bangladesh", value: "bangladesh" },
  { label: "Barbados", value: "barbados" },
  { label: "Belarus", value: "belarus" },
  { label: "Belgium", value: "belgium" },
  { label: "Belize", value: "belize" },
  { label: "Benin", value: "benin" },
  { label: "Bhutan", value: "bhutan" },
  { label: "Bolivia", value: "bolivia" },
  { label: "Bosnia and Herzegovina", value: "bosnia-and-herzegovina" },
  { label: "Botswana", value: "botswana" },
  { label: "Brazil", value: "brazil" },
  { label: "Brunei", value: "brunei" },
  { label: "Bulgaria", value: "bulgaria" },
  { label: "Burkina Faso", value: "burkina-faso" },
  { label: "Burundi", value: "burundi" },
  { label: "Cambodia", value: "cambodia" },
  { label: "Cameroon", value: "cameroon" },
  { label: "Canada", value: "canada" },
  { label: "Cape Verde", value: "cape-verde" },
  { label: "Central African Republic", value: "central-african-republic" },
  { label: "Chad", value: "chad" },
  { label: "Chile", value: "chile" },
  { label: "China", value: "china" },
  { label: "Colombia", value: "colombia" },
  { label: "Comoros", value: "comoros" },
  { label: "Congo", value: "congo" },
  { label: "Costa Rica", value: "costa-rica" },
  { label: "Croatia", value: "croatia" },
  { label: "Cuba", value: "cuba" },
  { label: "Cyprus", value: "cyprus" },
  { label: "Czech Republic", value: "czech-republic" },
  { label: "Denmark", value: "denmark" },
  { label: "Djibouti", value: "djibouti" },
  { label: "Dominica", value: "dominica" },
  { label: "Dominican Republic", value: "dominican-republic" },
  { label: "East Timor", value: "east-timor" },
  { label: "Ecuador", value: "ecuador" },
  { label: "Egypt", value: "egypt" },
  { label: "El Salvador", value: "el-salvador" },
  { label: "Equatorial Guinea", value: "equatorial-guinea" },
  { label: "Eritrea", value: "eritrea" },
  { label: "Estonia", value: "estonia" },
  { label: "Eswatini", value: "eswatini" },
  { label: "Ethiopia", value: "ethiopia" },
  { label: "Fiji", value: "fiji" },
  { label: "Finland", value: "finland" },
  { label: "France", value: "france" },
  { label: "Gabon", value: "gabon" },
  { label: "Gambia", value: "gambia" },
  { label: "Georgia", value: "georgia" },
  { label: "Germany", value: "germany" },
  { label: "Ghana", value: "ghana" },
  { label: "Greece", value: "greece" },
  { label: "Grenada", value: "grenada" },
  { label: "Guatemala", value: "guatemala" },
  { label: "Guinea", value: "guinea" },
  { label: "Guyana", value: "guyana" },
  { label: "Haiti", value: "haiti" },
  { label: "Honduras", value: "honduras" },
  { label: "Hungary", value: "hungary" },
  { label: "Iceland", value: "iceland" },
  { label: "India", value: "india" },
  { label: "Indonesia", value: "indonesia" },
  { label: "Iran", value: "iran" },
  { label: "Iraq", value: "iraq" },
  { label: "Ireland", value: "ireland" },
  { label: "Israel", value: "israel" },
  { label: "Italy", value: "italy" },
  { label: "Ivory Coast", value: "ivory-coast" },
  { label: "Jamaica", value: "jamaica" },
  { label: "Japan", value: "japan" },
  { label: "Jordan", value: "jordan" },
  { label: "Kazakhstan", value: "kazakhstan" },
  { label: "Kenya", value: "kenya" },
  { label: "Kiribati", value: "kiribati" },
  { label: "Kosovo", value: "kosovo" },
  { label: "Kuwait", value: "kuwait" },
  { label: "Kyrgyzstan", value: "kyrgyzstan" },
  { label: "Laos", value: "laos" },
  { label: "Latvia", value: "latvia" },
  { label: "Lebanon", value: "lebanon" },
  { label: "Lesotho", value: "lesotho" },
  { label: "Liberia", value: "liberia" },
  { label: "Libya", value: "libya" },
  { label: "Liechtenstein", value: "liechtenstein" },
  { label: "Lithuania", value: "lithuania" },
  { label: "Luxembourg", value: "luxembourg" },
  { label: "Madagascar", value: "madagascar" },
  { label: "Malawi", value: "malawi" },
  { label: "Malaysia", value: "malaysia" },
  { label: "Maldives", value: "maldives" },
  { label: "Mali", value: "mali" },
  { label: "Malta", value: "malta" },
  { label: "Marshall Islands", value: "marshall-islands" },
  { label: "Mauritania", value: "mauritania" },
  { label: "Mauritius", value: "mauritius" },
  { label: "Mexico", value: "mexico" },
  { label: "Micronesia", value: "micronesia" },
  { label: "Moldova", value: "moldova" },
  { label: "Monaco", value: "monaco" },
  { label: "Mongolia", value: "mongolia" },
  { label: "Montenegro", value: "montenegro" },
  { label: "Morocco", value: "morocco" },
  { label: "Mozambique", value: "mozambique" },
  { label: "Myanmar", value: "myanmar" },
  { label: "Namibia", value: "namibia" },
  { label: "Nauru", value: "nauru" },
  { label: "Nepal", value: "nepal" },
  { label: "Netherlands", value: "netherlands" },
  { label: "New Zealand", value: "new-zealand" },
  { label: "Nicaragua", value: "nicaragua" },
  { label: "Niger", value: "niger" },
  { label: "Nigeria", value: "nigeria" },
  { label: "North Korea", value: "north-korea" },
  { label: "North Macedonia", value: "north-macedonia" },
  { label: "Norway", value: "norway" },
  { label: "Oman", value: "oman" },
  { label: "Pakistan", value: "pakistan" },
  { label: "Palau", value: "palau" },
  { label: "Palestine", value: "palestine" },
  { label: "Panama", value: "panama" },
  { label: "Papua New Guinea", value: "papua-new-guinea" },
  { label: "Paraguay", value: "paraguay" },
  { label: "Peru", value: "peru" },
  { label: "Philippines", value: "philippines" },
  { label: "Poland", value: "poland" },
  { label: "Portugal", value: "portugal" },
  { label: "Qatar", value: "qatar" },
  { label: "Romania", value: "romania" },
  { label: "Russia", value: "russia" },
  { label: "Rwanda", value: "rwanda" },
  { label: "Saint Kitts and Nevis", value: "saint-kitts-and-nevis" },
  { label: "Saint Lucia", value: "saint-lucia" },
  { label: "Saint Vincent and the Grenadines", value: "saint-vincent-and-the-grenadines" },
  { label: "Samoa", value: "samoa" },
  { label: "San Marino", value: "san-marino" },
  { label: "Sao Tome and Principe", value: "sao-tome-and-principe" },
  { label: "Saudi Arabia", value: "saudi-arabia" },
  { label: "Senegal", value: "senegal" },
  { label: "Serbia", value: "serbia" },
  { label: "Seychelles", value: "seychelles" },
  { label: "Sierra Leone", value: "sierra-leone" },
  { label: "Singapore", value: "singapore" },
  { label: "Slovakia", value: "slovakia" },
  { label: "Slovenia", value: "slovenia" },
  { label: "Solomon Islands", value: "solomon-islands" },
  { label: "Somalia", value: "somalia" },
  { label: "South Africa", value: "south-africa" },
  { label: "South Korea", value: "south-korea" },
  { label: "South Sudan", value: "south-sudan" },
  { label: "Spain", value: "spain" },
  { label: "Sudan", value: "sudan" },
  { label: "Suriname", value: "suriname" },
  { label: "Sweden", value: "sweden" },
  { label: "Switzerland", value: "switzerland" },
  { label: "Syria", value: "syria" },
  { label: "Taiwan", value: "taiwan" },
  { label: "Tajikistan", value: "tajikistan" },
  { label: "Tanzania", value: "tanzania" },
  { label: "Thailand", value: "thailand" },
  { label: "Togo", value: "togo" },
  { label: "Tonga", value: "tonga" },
  { label: "Trinidad and Tobago", value: "trinidad-and-tobago" },
  { label: "Tunisia", value: "tunisia" },
  { label: "Turkey", value: "turkey" },
  { label: "Turkmenistan", value: "turkmenistan" },
  { label: "Tuvalu", value: "tuvalu" },
  { label: "Uganda", value: "uganda" },
  { label: "Ukraine", value: "ukraine" },
  { label: "United Arab Emirates", value: "uae" },
  { label: "United Kingdom", value: "uk" },
  { label: "United States", value: "usa" },
  { label: "Uruguay", value: "uruguay" },
  { label: "Uzbekistan", value: "uzbekistan" },
  { label: "Vanuatu", value: "vanuatu" },
  { label: "Vatican City", value: "vatican-city" },
  { label: "Venezuela", value: "venezuela" },
  { label: "Vietnam", value: "vietnam" },
  { label: "Yemen", value: "yemen" },
  { label: "Zambia", value: "zambia" },
  { label: "Zimbabwe", value: "zimbabwe" },
];

export default function ReservationEngine({ locations, initialValues }: ReservationEngineProps) {

  const searchParams = useSearchParams();


  const [age, setAge] = useState(initialValues?.age ?? "21");
  const [country, setCountry] = useState(initialValues?.country ?? "sri-lanka");
  const router = useRouter();
  const t = useTranslations('reservation_page.reservation_widget');
  // When true the age was calculated from the logged-in user's profile and
  // must not be changed by the user.
  const [ageLocked, setAgeLocked] = useState(false);
  // The actual numeric age (may exceed 26); sent to the API.
  const [actualAge, setActualAge] = useState<number | null>(null);

  const [pickupLocation, setPickupLocation] = useState(
    initialValues?.pickupLocation ?? ''
  );
  const [dropoffLocation, setDropoffLocation] = useState(
    initialValues?.dropoffLocation ?? ''
  );
  const [sameReturnLocation, setSameReturnLocation] = useState(
    initialValues?.sameReturnLocation ?? true
  );

  const [limitedMileage, setLimitedMileage] = useState(
    initialValues?.limitedMileage ?? true
  )

  const [pickupDate, setPickupDate] = useState(initialValues?.pickupDate ?? '');
  const [dropoffDate, setDropoffDate] = useState(
    initialValues?.dropoffDate ?? ''
  );
  const [pickupTime, setPickupTime] = useState(
    initialValues?.pickupTime ? initialValues.pickupTime.slice(0, 5) : '10:00'
  );
  const [dropoffTime, setDropoffTime] = useState(
    initialValues?.dropoffTime ? initialValues.dropoffTime.slice(0, 5) : '10:00'
  );

  const [driverAge, setDriverAge] = useState('');
  const [driverLiveInCountry, setDriverLiveInCountry] = useState('');

  const [couponCode, setCouponCode] = useState(searchParams.get('coupon_code') ?? '');

  // On mount: if the user is logged in and has a profile with dateOfBirth,
  // compute age, auto-fill the selector, and lock it.
  useEffect(() => {
    async function tryPrefillAge() {
      try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) return;
        const data = await res.json();
        const dob: string | undefined = data?.profile?.dateOfBirth;
        if (!dob) return;

        const today = new Date();
        const birth = new Date(dob);
        let computed = today.getFullYear() - birth.getFullYear();
        const m = today.getMonth() - birth.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) computed -= 1;
        if (computed < 18) return; // below minimum — don't lock

        setActualAge(computed);
        // Display value: cap at "26" so the selector shows "26+" for older drivers
        const displayValue = computed >= 26 ? "26" : String(computed);
        setAge(displayValue);
        setAgeLocked(true);
      } catch {
        // Silently ignore — the user can still pick their age manually
      }
    }

    tryPrefillAge();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

    if (limitedMileage !== undefined) {
      params.set('limited_mileage', String(limitedMileage));
    }

    params.set('pick_up_date', pickupDate);
    params.set('drop_off_date', dropoffDate);
    params.set('driver_age', actualAge !== null ? String(actualAge) : age);
    params.set('driver_live_in_country', country);

    params.set(
      'pick_up_time',
      pickupTime.includes(':') ? `${pickupTime}:00` : pickupTime,
    );

    params.set(
      'drop_off_time',
      dropoffTime.includes(':') ? `${dropoffTime}:00` : dropoffTime,
    );

    if (couponCode) {
      params.set('coupon_code', couponCode);
    }

    trackSearchVehicles({
      pickupLocation,
      dropoffLocation: !sameReturnLocation ? dropoffLocation : pickupLocation,
      pickupDate,
      dropoffDate,
      pickupTime,
      dropoffTime,
      driverAge: actualAge !== null ? actualAge : age,
    });

    router.push(`/reserve?${params.toString()}`);
  }


  return (
    <form
      onSubmit={handleSearch}
      className="relative flex w-full max-w-[90rem] flex-col gap-[1.5625rem] rounded-[0.625rem] bg-white p-[2.1875rem] border border-[#D9D9D9] z-50"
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

          <div className="flex flex-col md:flex-row w-full min-w-0 gap-[0.625rem]">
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

        <DateRangeSection
          pickupDate={pickupDate}
          dropoffDate={dropoffDate}
          pickupTime={pickupTime}
          dropoffTime={dropoffTime}
          onPickupTimeChange={setPickupTime}
          onDropoffTimeChange={setDropoffTime}
          onDatesChange={(pickup, dropoff) => {
            setPickupDate(pickup);
            setDropoffDate(dropoff);
          }}
          pickupLabel={t('reservation_form.pick_up_and_drop_off_time.pick_up')}
          dropoffLabel={t('reservation_form.pick_up_and_drop_off_time.drop_off')}
        />
      </div>


      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between w-full">
        <div className="relative flex flex-wrap items-center gap-3 sm:gap-4 z-20">
          <AgeSelect
            label="I am"
            value={age}
            options={ageOptions}
            onChange={ageLocked ? () => {} : setAge}
            disabled={ageLocked}
          />

          <CountrySelect
            label="I live in"
            value={country}
            options={countryOptions}
            onChange={setCountry}
          />

          <MileageSelect
            value={limitedMileage}
            options={mileageOptions}
            onChange={setLimitedMileage}
          />
        </div>
        <Button variant="primary" className="w-full sm:w-auto" type="submit">{t('reservation_form.search_button')}</Button>
      </div>
    </form>
  );
}

function AgeSelect({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: {
  label: string;
  value: string;
  options: { label: string; value: string }[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isMobileOrTablet, setIsMobileOrTablet] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  const closeModal = () => {
    if (isMobileOrTablet) {
      setIsClosing(true);
      setTimeout(() => {
        setIsOpen(false);
        setIsClosing(false);
      }, 240);
    } else {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    const updateSize = () => setIsMobileOrTablet(window.innerWidth < 1024);
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  useEffect(() => {
    if (isMobileOrTablet && (isOpen || isClosing)) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [isOpen, isClosing, isMobileOrTablet]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        !isMobileOrTablet &&
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeModal();
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isMobileOrTablet]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && (isOpen ? closeModal() : setIsOpen(true))}
        className={`flex items-center gap-2 rounded-[0.3125rem] border px-3 py-2 text-sm text-[#666] transition-colors focus:outline-none ${
          disabled
            ? 'border-[#D9D9D9] bg-[#F5F5F5] cursor-not-allowed opacity-75'
            : 'cursor-pointer border-[#D9D9D9] bg-white hover:border-[#761B6F] focus:border-[#761B6F]'
        }`}
        title={disabled ? 'Age is set from your account profile' : undefined}
      >
        <span className="shrink-0 text-sm font-normal text-[#666]">{label}</span>
        <span className="font-semibold text-gray-900">{selectedOption?.label || value}</span>
        {!disabled && (
          <ChevronDown
            size={14}
            className={`text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          />
        )}
      </button>

      {(isOpen || isClosing) && (() => {
        const ageContent = (
          <div
            className={
              isMobileOrTablet
                ? `fixed inset-0 z-[999999] flex flex-col bg-white p-4 sm:p-6 ${
                    isClosing ? 'animate-modal-slide-down' : 'animate-modal-slide-up'
                  }`
                : 'absolute left-0 top-[calc(100%+0.375rem)] z-50 max-h-56 w-32 overflow-y-auto rounded-md border border-[#D9D9D9] bg-white py-1 shadow-xl'
            }
          >
            {/* Mobile / Tablet Header */}
            {isMobileOrTablet && (
              <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
                <div>
                  <p className="text-base font-semibold text-gray-900">Select Age</p>
                  <p className="text-xs text-gray-500">Selected: {selectedOption?.label || value}</p>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-gray-100 text-gray-600 transition-colors hover:bg-gray-200"
                  aria-label="Close"
                >
                  <X size={20} />
                </button>
              </div>
            )}

            <div
              className={
                isMobileOrTablet
                  ? 'grid flex-1 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4'
                  : 'space-y-0'
              }
            >
              {options.map((option) => {
                const isSelected = option.value === value;
                return (
                  <button
                    type="button"
                    key={option.value}
                    onClick={() => {
                      onChange(option.value);
                      closeModal();
                    }}
                    className={
                      isMobileOrTablet
                        ? `flex cursor-pointer items-center justify-center rounded-md border py-3 text-sm transition-colors ${
                            isSelected
                              ? 'border-[#761B6F] bg-[#761B6F] font-bold text-white'
                              : 'border-gray-200 text-gray-800 hover:border-[#761B6F] hover:bg-gray-50'
                          }`
                        : `flex w-full cursor-pointer items-center px-4 py-2 text-sm transition-colors ${
                            isSelected
                              ? 'bg-[#761B6F]/10 font-bold text-[#761B6F]'
                              : 'font-normal text-gray-800 hover:bg-[#761B6F]/5'
                          }`
                    }
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
        );

        return isMobileOrTablet ? createPortal(ageContent, document.body) : ageContent;
      })()}
    </div>
  );
}

function CountrySelect({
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
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileOrTablet, setIsMobileOrTablet] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<HTMLButtonElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  const closeModal = () => {
    if (isMobileOrTablet) {
      setIsClosing(true);
      setTimeout(() => {
        setIsOpen(false);
        setIsClosing(false);
      }, 240);
    } else {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    const updateSize = () => setIsMobileOrTablet(window.innerWidth < 1024);
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  useEffect(() => {
    if (isMobileOrTablet && (isOpen || isClosing)) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [isOpen, isClosing, isMobileOrTablet]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        !isMobileOrTablet &&
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeModal();
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
      setTimeout(() => {
        selectedRef.current?.scrollIntoView({ block: 'nearest' });
      }, 0);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isMobileOrTablet]);

  const filtered = searchQuery.trim()
    ? options.filter((c) =>
      c.label.toLowerCase().includes(searchQuery.toLowerCase())
    )
    : options;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => (isOpen ? closeModal() : setIsOpen(true))}
        className="flex cursor-pointer items-center gap-2 rounded-[0.3125rem] border border-[#D9D9D9] bg-white px-3 py-2 text-sm text-[#666] transition-colors hover:border-[#761B6F] focus:border-[#761B6F] focus:outline-none"
      >
        <span className="shrink-0 text-sm font-normal text-[#666]">{label}</span>
        <span className="max-w-[9.5rem] truncate font-semibold text-gray-900">
          {selectedOption?.label || value}
        </span>
        <ChevronDown
          size={14}
          className={`text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''
            }`}
        />
      </button>

      {(isOpen || isClosing) && (() => {
        const countryContent = (
          <div
            className={
              isMobileOrTablet
                ? `fixed inset-0 z-[999999] flex flex-col bg-white p-4 sm:p-6 ${
                    isClosing ? 'animate-modal-slide-down' : 'animate-modal-slide-up'
                  }`
                : 'absolute left-0 top-[calc(100%+0.375rem)] z-50 flex max-h-72 w-64 flex-col overflow-hidden rounded-md border border-[#D9D9D9] bg-white shadow-xl'
            }
          >
            {/* Mobile / Tablet Header */}
            {isMobileOrTablet && (
              <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
                <div>
                  <p className="text-base font-semibold text-gray-900">Select Country of Residence</p>
                  <p className="text-xs text-gray-500">Selected: {selectedOption?.label || value}</p>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-gray-100 text-gray-600 transition-colors hover:bg-gray-200"
                  aria-label="Close"
                >
                  <X size={20} />
                </button>
              </div>
            )}

            {/* Search bar */}
            <div className={isMobileOrTablet ? 'mb-3' : 'sticky top-0 z-10 border-b border-gray-100 bg-white p-2'}>
              <div className="relative flex items-center">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-2.5 text-gray-400"
                />
                <input
                  type="text"
                  placeholder="Search country..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-md border border-gray-200 bg-gray-50 py-2.5 pl-8 pr-7 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition-colors focus:border-[#761B6F] focus:bg-white lg:py-1.5"
                  autoFocus={isMobileOrTablet}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 text-gray-400 hover:text-gray-600 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* List of countries */}
            <div className={`overflow-y-auto divide-y divide-gray-50 ${isMobileOrTablet ? 'flex-1' : 'max-h-56 py-1'}`}>
              {filtered.length > 0 ? (
                filtered.map((country) => {
                  const isSelected = country.value === value;
                  return (
                    <button
                      type="button"
                      key={country.value}
                      ref={isSelected ? selectedRef : null}
                      onClick={() => {
                        onChange(country.value);
                        setSearchQuery('');
                        closeModal();
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-sm transition-colors lg:py-2 ${isSelected
                        ? 'bg-[#761B6F]/10 font-bold text-[#761B6F]'
                        : 'font-normal text-gray-800 hover:bg-[#761B6F]/5'
                        }`}
                    >
                      <span className="truncate">{country.label}</span>
                    </button>
                  );
                })
              ) : (
                <div className="py-6 text-center text-sm text-gray-400">
                  No countries found
                </div>
              )}
            </div>
          </div>
        );

        return isMobileOrTablet ? createPortal(countryContent, document.body) : countryContent;
      })()}
    </div>
  );
}

function MileageSelect({
  label,
  value,
  options,
  onChange,
}: {
  label?: string;
  value: boolean;
  options: { label: string; value: string }[];
  onChange: (value: boolean) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === String(value));

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex cursor-pointer items-center gap-2 rounded-[0.3125rem] border border-[#D9D9D9] bg-white px-3 py-2 text-sm text-[#666] transition-colors hover:border-[#761B6F] focus:border-[#761B6F] focus:outline-none"
      >
        {label && <span className="shrink-0 text-sm font-normal text-[#666]">{label}</span>}
        <span className="font-semibold text-gray-900">
          {selectedOption?.label || (value ? 'Limited Mileage' : 'Unlimited Mileage')}
        </span>
        <ChevronDown
          size={14}
          className={`text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''
            }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 top-[calc(100%+0.375rem)] z-50 w-44 overflow-y-auto rounded-md border border-[#D9D9D9] bg-white py-1 shadow-xl">
          {options.map((option) => {
            const isSelected = option.value === String(value);
            return (
              <button
                type="button"
                key={option.value}
                onClick={() => {
                  onChange(option.value === 'true');
                  setIsOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center px-4 py-2 text-sm transition-colors ${isSelected
                  ? 'bg-[#761B6F]/10 font-bold text-[#761B6F]'
                  : 'font-normal text-gray-800 hover:bg-[#761B6F]/5'
                  }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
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
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileOrTablet, setIsMobileOrTablet] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedLocation = locations.find((loc) => loc.id === value);

  const closeModal = () => {
    if (isMobileOrTablet) {
      setIsClosing(true);
      setTimeout(() => {
        setIsOpen(false);
        setIsClosing(false);
      }, 240);
    } else {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    const updateSize = () => setIsMobileOrTablet(window.innerWidth < 1024);
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  useEffect(() => {
    if (isMobileOrTablet && (isOpen || isClosing)) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [isOpen, isClosing, isMobileOrTablet]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        !isMobileOrTablet &&
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeModal();
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isMobileOrTablet]);

  const filteredLocations = searchQuery.trim()
    ? locations.filter((loc) => {
      const query = searchQuery.toLowerCase();
      return (
        loc.name.toLowerCase().includes(query) ||
        (loc.city && loc.city.toLowerCase().includes(query)) ||
        (loc.country && loc.country.toLowerCase().includes(query))
      );
    })
    : locations;

  const getLocationSubtitle = (loc: FleetLocation) => {
    return [loc.city, loc.country].filter(Boolean).join(', ');
  };

  return (
    <div ref={containerRef} className="relative min-w-0 flex-1">
      <button
        type="button"
        onClick={() => (isOpen ? closeModal() : setIsOpen(true))}
        className={`${FIELD_SHELL} w-full cursor-pointer px-4 text-left transition-colors focus:border-[#761B6F] focus:outline-none`}
      >
        <div className="mr-3 shrink-0">
          {selectedLocation ? (
            selectedLocation.is_airport ? (
              <PlaneTakeoff
                size={20}
                strokeWidth={1.8}
                className="text-[#761B6F]"
              />
            ) : (
              <BuildingComplex
                size={20}
                strokeWidth={1.8}
                className="text-[#761B6F]"
              />
            )
          ) : (
            <MapPin
              size={22}
              strokeWidth={1.5}
              className="text-[#761B6F]"
            />
          )}
        </div>

        <div className="min-w-0 flex-1">
          {selectedLocation ? (
            <div className="flex flex-col justify-center leading-tight">
              <span className="truncate text-sm font-semibold text-gray-900">
                {selectedLocation.name}
              </span>
              {getLocationSubtitle(selectedLocation) && (
                <span className="truncate text-[11px] text-gray-500">
                  {getLocationSubtitle(selectedLocation)}
                </span>
              )}
            </div>
          ) : (
            <span className="truncate text-base text-[#666]">{placeholder}</span>
          )}
        </div>

        <ChevronDown
          size={18}
          className={`ml-2 shrink-0 text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''
            }`}
        />
      </button>

      {/* Hidden input for HTML form validation */}
      <input
        type="text"
        tabIndex={-1}
        className="sr-only"
        value={value}
        required
        onChange={() => { }}
      />

      {(isOpen || isClosing) && (() => {
        const locationContent = (
          <div
            className={
              isMobileOrTablet
                ? `fixed inset-0 z-[999999] flex flex-col bg-white p-4 sm:p-6 ${
                    isClosing ? 'animate-modal-slide-down' : 'animate-modal-slide-up'
                  }`
                : 'absolute left-0 top-[calc(100%+0.375rem)] z-50 w-full min-w-[18rem] rounded-[0.5rem] border border-[#D9D9D9] bg-white shadow-xl overflow-hidden py-1'
            }
          >
            {/* Mobile / Tablet Header */}
            {isMobileOrTablet && (
              <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
                <div>
                  <p className="text-base font-semibold text-gray-900">Select Location</p>
                  <p className="text-xs text-gray-500">{selectedLocation ? selectedLocation.name : placeholder}</p>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-gray-100 text-gray-600 transition-colors hover:bg-gray-200"
                  aria-label="Close"
                >
                  <X size={20} />
                </button>
              </div>
            )}

            {/* Search Bar (commented out) */}
            {/* <div className={isMobileOrTablet ? 'mb-3' : 'sticky top-0 z-10 border-b border-gray-100 bg-white p-2'}>
              <div className="relative flex items-center">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3 text-gray-400"
                />
                <input
                  type="text"
                  placeholder="Search location, airport, city..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-md border border-gray-200 bg-gray-50 py-2.5 pl-9 pr-8 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition-colors focus:border-[#761B6F] focus:bg-white lg:py-1.5"
                  autoFocus={isMobileOrTablet}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 text-gray-400 hover:text-gray-600 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div> */}

            <div className={`overflow-y-auto divide-y divide-gray-50 ${isMobileOrTablet ? 'flex-1' : 'max-h-64'}`}>
              {filteredLocations.length > 0 ? (
                filteredLocations.map((loc) => {
                  const isSelected = loc.id === value;
                  const subtitle = getLocationSubtitle(loc);

                  return (
                    <button
                      type="button"
                      key={loc.id}
                      onClick={() => {
                        onChange(loc.id);
                        setSearchQuery('');
                        closeModal();
                      }}
                      className={`flex w-full cursor-pointer items-center gap-3.5 px-4 py-3 text-left transition-colors hover:bg-[#761B6F]/5 lg:py-2.5 ${
                        isSelected ? 'bg-[#761B6F]/10' : ''
                      }`}
                    >
                      <div className="shrink-0 text-[#761B6F]">
                        {loc.is_airport ? (
                          <PlaneTakeoff size={22} strokeWidth={1.8} />
                        ) : (
                          <BuildingComplex size={22} strokeWidth={1.8} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-gray-900 leading-tight">
                          {loc.name}
                        </div>
                        {subtitle && (
                          <div className="truncate text-xs text-gray-500 leading-tight mt-0.5">
                            {subtitle}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="px-4 py-6 text-center text-sm text-gray-400">
                  No locations found
                </div>
              )}
            </div>
          </div>
        );

        return isMobileOrTablet ? createPortal(locationContent, document.body) : locationContent;
      })()}
    </div>
  );
}

type DateRangeSectionProps = {
  pickupDate: string;
  dropoffDate: string;
  pickupTime: string;
  dropoffTime: string;
  onPickupTimeChange: (time: string) => void;
  onDropoffTimeChange: (time: string) => void;
  onDatesChange: (pickup: string, dropoff: string) => void;
  pickupLabel: string;
  dropoffLabel: string;
};

function parseDateString(str: string): Date | null {
  if (!str) return null;
  const parts = str.split('-');
  if (parts.length !== 3) return null;
  const [y, m, d] = parts.map(Number);
  return new Date(y, m - 1, d);
}

function formatDateKey(year: number, month: number, day: number): string {
  const y = String(year);
  const m = String(month + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatSummaryDate(dateStr: string): string {
  const d = parseDateString(dateStr);
  if (!d) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatDisplayDate(dateStr: string): string {
  const d = parseDateString(dateStr);
  if (!d) return '';
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function getDaysCount(startStr: string, endStr: string): number {
  const start = parseDateString(startStr);
  const end = parseDateString(endStr);
  if (!start || !end) return 0;
  const diffTime = end.getTime() - start.getTime();
  return Math.max(0, Math.round(diffTime / (1000 * 60 * 60 * 24)));
}

function getTodayString(): string {
  const now = new Date();
  return formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

function DateRangeSection({
  pickupDate,
  dropoffDate,
  pickupTime,
  dropoffTime,
  onPickupTimeChange,
  onDropoffTimeChange,
  onDatesChange,
  pickupLabel,
  dropoffLabel,
}: DateRangeSectionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [selectingPhase, setSelectingPhase] = useState<'pickup' | 'dropoff'>('pickup');
  const [tempPickup, setTempPickup] = useState(pickupDate);
  const [tempDropoff, setTempDropoff] = useState(dropoffDate);
  const [hoverDate, setHoverDate] = useState<string | null>(null);
  const [isMobileOrTablet, setIsMobileOrTablet] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const todayStr = getTodayString();

  const closeModal = () => {
    if (isMobileOrTablet) {
      setIsClosing(true);
      setTimeout(() => {
        setIsOpen(false);
        setIsClosing(false);
      }, 240);
    } else {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    const updateSize = () => setIsMobileOrTablet(window.innerWidth < 1024);
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  useEffect(() => {
    if (isMobileOrTablet && (isOpen || isClosing)) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [isOpen, isClosing, isMobileOrTablet]);

  const [viewDate, setViewDate] = useState(() => {
    if (pickupDate) {
      const d = parseDateString(pickupDate);
      if (d) return new Date(d.getFullYear(), d.getMonth(), 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  useEffect(() => {
    setTempPickup(pickupDate);
    setTempDropoff(dropoffDate);
  }, [pickupDate, dropoffDate]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        !isMobileOrTablet &&
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeModal();
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isMobileOrTablet]);

  const month1Date = viewDate;
  const month2Date = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);

  const now = new Date();
  const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const isPrevDisabled =
    viewDate.getFullYear() < currentMonthStart.getFullYear() ||
    (viewDate.getFullYear() === currentMonthStart.getFullYear() &&
      viewDate.getMonth() <= currentMonthStart.getMonth());

  const handlePrevMonth = () => {
    if (isPrevDisabled) return;
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
  };

  const handleDateClick = (dateStr: string) => {
    if (selectingPhase === 'pickup' || !tempPickup) {
      setTempPickup(dateStr);
      setTempDropoff('');
      setSelectingPhase('dropoff');
    } else {
      if (dateStr < tempPickup) {
        setTempPickup(dateStr);
        setTempDropoff('');
        setSelectingPhase('dropoff');
      } else {
        setTempDropoff(dateStr);
        setSelectingPhase('pickup');
        onDatesChange(tempPickup, dateStr);
        setTimeout(() => {
          closeModal();
        }, 350);
      }
    }
  };

  const getSummary = () => {
    if (tempPickup && tempDropoff) {
      const days = getDaysCount(tempPickup, tempDropoff);
      const daysText = days === 0 ? '1 day' : `${days} ${days === 1 ? 'day' : 'days'}`;
      return `${formatSummaryDate(tempPickup)} – ${formatSummaryDate(tempDropoff)} (${daysText})`;
    }
    if (tempPickup) {
      return `${formatSummaryDate(tempPickup)} – Select return date`;
    }
    return 'Select pick-up and return dates';
  };

  return (
    <div
      ref={containerRef}
      className="relative flex min-w-0 flex-[2] flex-col gap-[0.625rem] lg:flex-row"
    >
      {/* Pick Up Column */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-[0.625rem]">
        <p className="!font-medium">{pickupLabel}</p>

        <div className={`${FIELD_SHELL} w-full`}>
          <button
            type="button"
            onClick={() => {
              setSelectingPhase('pickup');
              isOpen ? closeModal() : setIsOpen(true);
            }}
            className="flex h-full min-w-0 flex-1 cursor-pointer items-center px-4 text-left transition-colors hover:bg-gray-50 focus:outline-none"
          >
            <CalendarCheck
              size={22}
              strokeWidth={1.5}
              className="mr-3 shrink-0 text-[#761B6F]"
            />
            <span
              className={`truncate text-base ${pickupDate ? 'font-medium text-gray-900' : 'text-[#666]'
                }`}
            >
              {pickupDate ? formatDisplayDate(pickupDate) : 'Select date'}
            </span>
          </button>

          <TimeSelect value={pickupTime} onChange={onPickupTimeChange} />
        </div>
      </div>

      {/* Drop Off Column */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-[0.625rem]">
        <p className="!font-medium">{dropoffLabel}</p>

        <div className={`${FIELD_SHELL} w-full`}>
          <button
            type="button"
            onClick={() => {
              if (pickupDate) {
                setSelectingPhase('dropoff');
              } else {
                setSelectingPhase('pickup');
              }
              isOpen ? closeModal() : setIsOpen(true);
            }}
            className="flex h-full min-w-0 flex-1 cursor-pointer items-center px-4 text-left transition-colors hover:bg-gray-50 focus:outline-none"
          >
            <CalendarCheck
              size={22}
              strokeWidth={1.5}
              className="mr-3 shrink-0 text-[#761B6F]"
            />
            <span
              className={`truncate text-base ${dropoffDate ? 'font-medium text-gray-900' : 'text-[#666]'
                }`}
            >
              {dropoffDate ? formatDisplayDate(dropoffDate) : 'Select date'}
            </span>
          </button>

          <TimeSelect value={dropoffTime} onChange={onDropoffTimeChange} />
        </div>
      </div>

      {/* Hidden inputs for form validation */}
      <input
        type="text"
        className="sr-only"
        value={pickupDate}
        required
        tabIndex={-1}
        onChange={() => { }}
      />
      <input
        type="text"
        className="sr-only"
        value={dropoffDate}
        required
        tabIndex={-1}
        onChange={() => { }}
      />

      {/* Date Range Picker Popover */}
      {(isOpen || isClosing) && (() => {
        const datePickerContent = (
          <div
            className={
              isMobileOrTablet
                ? `fixed inset-0 z-[999999] flex flex-col overflow-y-auto bg-white p-4 sm:p-6 ${
                    isClosing ? 'animate-modal-slide-down' : 'animate-modal-slide-up'
                  }`
                : 'absolute right-0 top-[calc(100%+0.5rem)] z-50 w-full max-w-[620px] rounded-xl border border-[#D9D9D9] bg-white p-5 shadow-2xl'
            }
          >
            {/* Mobile / Tablet Header */}
            {isMobileOrTablet && (
              <div className="mb-3 flex shrink-0 items-center justify-between border-b border-gray-100 pb-3">
                <div>
                  <p className="text-base font-semibold text-gray-900">
                    {selectingPhase === 'pickup' ? 'Select Pick-up Date' : 'Select Return Date'}
                  </p>
                  <p className="text-xs text-gray-500">
                    {tempPickup ? `Pick-up: ${formatSummaryDate(tempPickup)}` : 'Tap to select'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-gray-100 text-gray-600 transition-colors hover:bg-gray-200"
                  aria-label="Close"
                >
                  <X size={20} />
                </button>
              </div>
            )}

            <div>
              {/* Header navigation and month titles */}
              <div className="flex items-center justify-between pb-4">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  disabled={isPrevDisabled}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-20"
                  aria-label="Previous month"
                >
                  <ChevronLeft size={20} />
                </button>

                <div className="flex flex-1 justify-around text-base font-semibold text-gray-900">
                  <span className="text-center text-sm font-semibold text-gray-700 sm:hidden">
                    {month1Date.toLocaleString('en-US', { month: 'short' })} – {month2Date.toLocaleString('en-US', { month: 'short', year: 'numeric' })}
                  </span>
                  <span className="hidden text-center sm:inline-block">
                    {month1Date.toLocaleString('en-US', {
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                  <span className="hidden text-center sm:inline-block">
                    {month2Date.toLocaleString('en-US', {
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-gray-100"
                  aria-label="Next month"
                >
                  <ChevronRight size={20} />
                </button>
              </div>

              {/* Calendars: 2 months vertically on mobile, 2 months horizontally on sm+ */}
              <div className="flex flex-col gap-6 sm:flex-row sm:gap-8">
                <div className="flex-1">
                  <div className="mb-2 text-center text-sm font-semibold text-gray-900 sm:hidden">
                    {month1Date.toLocaleString('en-US', {
                      month: 'long',
                      year: 'numeric',
                    })}
                  </div>
                  <MonthGrid
                    year={month1Date.getFullYear()}
                    month={month1Date.getMonth()}
                    pickupDate={tempPickup}
                    dropoffDate={tempDropoff}
                    hoverDate={hoverDate}
                    todayStr={todayStr}
                    onDateClick={handleDateClick}
                    onDateHover={setHoverDate}
                  />
                </div>

                <div className="flex-1">
                  <div className="mb-2 text-center text-sm font-semibold text-gray-900 sm:hidden">
                    {month2Date.toLocaleString('en-US', {
                      month: 'long',
                      year: 'numeric',
                    })}
                  </div>
                  <MonthGrid
                    year={month2Date.getFullYear()}
                    month={month2Date.getMonth()}
                    pickupDate={tempPickup}
                    dropoffDate={tempDropoff}
                    hoverDate={hoverDate}
                    todayStr={todayStr}
                    onDateClick={handleDateClick}
                    onDateHover={setHoverDate}
                  />
                </div>
              </div>
            </div>

            {/* Bottom Summary Line & Mobile/Tablet Done Button */}
            <div className="mt-4 shrink-0 border-t border-gray-200 pt-3 text-center">
              <p className="text-sm font-semibold text-gray-800">{getSummary()}</p>
              {isMobileOrTablet && (
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="w-full rounded-[0.3125rem] bg-[#761B6F] py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
                  >
                    Done
                  </button>
                </div>
              )}
            </div>
          </div>
        );

        return isMobileOrTablet ? createPortal(datePickerContent, document.body) : datePickerContent;
      })()}
    </div>
  );
}

function MonthGrid({
  year,
  month,
  pickupDate,
  dropoffDate,
  hoverDate,
  todayStr,
  onDateClick,
  onDateHover,
}: {
  year: number;
  month: number;
  pickupDate: string;
  dropoffDate: string;
  hoverDate: string | null;
  todayStr: string;
  onDateClick: (dateStr: string) => void;
  onDateHover: (dateStr: string | null) => void;
}) {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = (new Date(year, month, 1).getDay() + 6) % 7; // Monday = 0

  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const days: (number | null)[] = [];
  for (let i = 0; i < firstDayOfWeek; i++) {
    days.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    days.push(d);
  }

  const effectiveEnd = dropoffDate || (hoverDate && hoverDate >= pickupDate ? hoverDate : '');

  return (
    <div className="flex-1" onMouseLeave={() => onDateHover(null)}>
      {/* Weekday headers */}
      <div className="grid grid-cols-7 text-center">
        {weekdays.map((day) => (
          <div key={day} className="py-1 text-xs font-medium text-gray-500">
            {day}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-y-2 py-1 text-center">
        {days.map((day, idx) => {
          if (day === null) {
            return <div key={`empty-${idx}`} className="h-10" />;
          }

          const dateStr = formatDateKey(year, month, day);
          const isPast = dateStr < todayStr;
          const isToday = dateStr === todayStr;
          const isPickup = dateStr === pickupDate;
          const isDropoff = dateStr === dropoffDate;
          const isSameDay = isPickup && isDropoff;

          const isInRange =
            pickupDate &&
            effectiveEnd &&
            dateStr > pickupDate &&
            dateStr < effectiveEnd;

          const hasRangeActive = pickupDate && effectiveEnd && pickupDate < effectiveEnd;

          return (
            <div
              key={dateStr}
              className="relative flex h-10 w-full items-center justify-center"
              onMouseEnter={() => {
                if (!isPast) onDateHover(dateStr);
              }}
            >
              {/* Range background strip */}
              {isInRange && (
                <div className="absolute inset-0 bg-[#761B6F]/10 pointer-events-none" />
              )}
              {isPickup && hasRangeActive && (
                <div className="absolute right-0 top-0 bottom-0 w-1/2 bg-[#761B6F]/10 pointer-events-none" />
              )}
              {isDropoff && hasRangeActive && (
                <div className="absolute left-0 top-0 bottom-0 w-1/2 bg-[#761B6F]/10 pointer-events-none" />
              )}

              {/* Pickup Top Badge */}
              {isPickup && (
                <div className="pointer-events-none absolute -top-3 left-1/2 z-20 flex -translate-x-1/2 items-center justify-center gap-1 rounded-t-sm bg-[#761B6F] px-1.5 py-[0.5px] text-white shadow-xs">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-white" />
                  <ArrowRight size={9} strokeWidth={2.5} />
                </div>
              )}

              {/* Dropoff Bottom Badge */}
              {isDropoff && (
                <div className="pointer-events-none absolute -bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center justify-center gap-1 rounded-b-sm bg-[#761B6F] px-1.5 py-[0.5px] text-white shadow-xs">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-white" />
                  <ArrowLeft size={9} strokeWidth={2.5} />
                </div>
              )}

              {/* Day Number Cell Button */}
              <button
                type="button"
                disabled={isPast}
                onClick={() => onDateClick(dateStr)}
                className={`relative z-10 flex h-9 w-9 items-center justify-center text-sm transition-colors ${isPickup || isDropoff
                  ? 'rounded-md border-2 border-[#761B6F] bg-white font-bold text-gray-900 shadow-xs'
                  : isInRange
                    ? 'font-semibold text-gray-900 hover:bg-[#761B6F]/15'
                    : isToday
                      ? 'rounded-full border border-gray-300 font-semibold text-gray-900 hover:bg-[#761B6F]/10'
                      : isPast
                        ? 'cursor-not-allowed text-gray-300'
                        : 'cursor-pointer rounded-md font-normal text-gray-800 hover:bg-[#761B6F]/10'
                  }`}
              >
                {day}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const TIME_SLOTS: string[] = [];
for (let hour = 0; hour < 24; hour++) {
  const h = String(hour).padStart(2, '0');
  TIME_SLOTS.push(`${h}:00`);
  TIME_SLOTS.push(`${h}:30`);
}

function TimeSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (time: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isMobileOrTablet, setIsMobileOrTablet] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedItemRef = useRef<HTMLButtonElement>(null);

  const displayTime = value ? value.slice(0, 5) : '10:00';

  const closeModal = () => {
    if (isMobileOrTablet) {
      setIsClosing(true);
      setTimeout(() => {
        setIsOpen(false);
        setIsClosing(false);
      }, 240);
    } else {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    const updateSize = () => setIsMobileOrTablet(window.innerWidth < 1024);
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  useEffect(() => {
    if (isMobileOrTablet && (isOpen || isClosing)) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [isOpen, isClosing, isMobileOrTablet]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        !isMobileOrTablet &&
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeModal();
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
      setTimeout(() => {
        selectedItemRef.current?.scrollIntoView({ block: 'nearest' });
      }, 0);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isMobileOrTablet]);

  return (
    <div ref={containerRef} className="relative flex h-full items-center border-l border-[#D9D9D9]">
      <button
        type="button"
        onClick={() => (isOpen ? closeModal() : setIsOpen(true))}
        className="flex h-full cursor-pointer items-center gap-1 px-3 text-sm font-semibold text-gray-800 transition-colors hover:bg-gray-50 focus:outline-none"
      >
        <span>{displayTime}</span>
        <ChevronDown
          size={14}
          className={`text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''
            }`}
        />
      </button>

      {(isOpen || isClosing) && (() => {
        const timeSelectContent = (
          <div
            className={
              isMobileOrTablet
                ? `fixed inset-0 z-[999999] flex flex-col bg-white p-4 sm:p-6 ${
                    isClosing ? 'animate-modal-slide-down' : 'animate-modal-slide-up'
                  }`
                : 'absolute right-0 top-[calc(100%+0.375rem)] z-50 max-h-56 w-28 overflow-y-auto rounded-md border border-[#D9D9D9] bg-white py-1 shadow-xl'
            }
          >
            {/* Mobile / Tablet Header */}
            {isMobileOrTablet && (
              <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
                <div>
                  <p className="text-base font-semibold text-gray-900">Select Time</p>
                  <p className="text-xs text-gray-500">Selected: {displayTime}</p>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-gray-100 text-gray-600 transition-colors hover:bg-gray-200"
                  aria-label="Close"
                >
                  <X size={20} />
                </button>
              </div>
            )}

            <div
              className={
                isMobileOrTablet
                  ? 'grid flex-1 grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-6'
                  : 'space-y-0'
              }
            >
              {TIME_SLOTS.map((slot) => {
                const isSelected = slot === displayTime;
                return (
                  <button
                    type="button"
                    key={slot}
                    ref={isSelected ? selectedItemRef : null}
                    onClick={() => {
                      onChange(slot);
                      closeModal();
                    }}
                    className={
                      isMobileOrTablet
                        ? `flex cursor-pointer items-center justify-center rounded-md border py-3 text-sm transition-colors ${
                            isSelected
                              ? 'border-[#761B6F] bg-[#761B6F] font-bold text-white'
                              : 'border-gray-200 text-gray-800 hover:border-[#761B6F] hover:bg-gray-50'
                          }`
                        : `flex w-full cursor-pointer items-center px-4 py-2 text-sm transition-colors ${
                            isSelected
                              ? 'bg-[#761B6F]/10 font-bold text-[#761B6F]'
                              : 'font-normal text-gray-800 hover:bg-[#761B6F]/5'
                          }`
                    }
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>
        );

        return isMobileOrTablet ? createPortal(timeSelectContent, document.body) : timeSelectContent;
      })()}
    </div>
  );
}

