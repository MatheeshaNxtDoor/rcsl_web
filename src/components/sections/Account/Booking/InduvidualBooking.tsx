'use client';

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import type { Profile } from '@/components/sections/Account/types';
import type { ApiBookingResponse } from "./types";
import LoadingOverlay from '@/components/common/LoadingOverlay';
import Button from '@/components/common/Button';
import { isModificationBlocked } from '@/lib/booking/cutoff';
import WelcomeCard from "../WelcomeCard";
import ProfileNavCard from "../ProfileNavCard";
import SecurityNavCard from "../SecurityNavCard";
import BookingsNavCard from "../BookingsNavCard";
import LogOutNavCard from "../LogOutNavCard";
import { CarFront, CalendarDays, MapPin, Shield, Globe, Gift, BadgeDollarSign, X, Info } from 'lucide-react';


interface BookingClientViewProps {
    bookingId: string;
}

type CancellationInfo = {
    cancellation: string;
    refundPercentage: number;
};

export function formatDate(date: string | null | undefined): string {
    if (!date) return '';
    const [year, month, day] = date.slice(0, 10).split('-').map(Number);
    if (!year || !month || !day) return date;
    return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric', // '2-digit' would give "23 Oct 26"
    });
}

// "60.0000000" -> "60.00". Returns '' when the value is missing/unparseable.
export function formatAmount(value: string | number | null | undefined): string {
    if (value === null || value === undefined || value === '') return '';
    const clean = typeof value === 'string' ? value.replace(/,/g, '').trim() : value;
    const n = Number(clean);
    if (!Number.isFinite(n)) return String(value);
    return n.toLocaleString('en-US', {
        useGrouping: true,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}


// "18.0000000" -> "18%" (trailing zeros dropped, unknown values pass through)
export function formatPercent(value: string | null | undefined): string {
    const n = Number(value);
    if (!Number.isFinite(n)) return value ?? '';
    return `${n}%`; // 18 -> "18%", 18.5 -> "18.5%"
}

const CURRENCY_SYMBOLS: Record<string, string> = {
    JPY: '¥',
    USD: '$',
    EUR: '€',
    GBP: '£',
    AUD: 'A$',
    CAD: 'CA$',
    SGD: 'S$',
    NZD: 'NZ$',
    INR: '₹',
    LKR: 'Rs.',
    CNY: '¥',
    CHF: 'CHF',
    THB: '฿',
    AED: 'AED',
};

export function getCurrencySymbol(currency: string | null | undefined): string {
    if (!currency) return '';
    const upper = currency.toUpperCase().trim();
    return CURRENCY_SYMBOLS[upper] ?? currency;
}

export default function InduvidualBooking({ bookingId }: BookingClientViewProps) {

    const t = useTranslations('')

    const router = useRouter();

    const [profile, setProfile] = useState<Profile | null>(null);
    const [userEmail, setUserEmail] = useState('');
    const [error, setError] = useState(false);

    const [isLoading, setIsLoading] = useState(true);

    const [bookingData, setBookingData] = useState<ApiBookingResponse | null>(null);

    const [cancelModalOpen, setCancelModalOpen] = useState(false);
    const [cancelInfo, setCancelInfo] = useState<CancellationInfo | null>(null);
    const [cancelLoading, setCancelLoading] = useState(false);
    const [confirmInput, setConfirmInput] = useState('');
    const [confirmLoading, setConfirmLoading] = useState(false);
    const [cancelError, setCancelError] = useState('');
    const [cancelSuccess, setCancelSuccess] = useState(false);

    const RENTAL_PACKAGE_CATEGORY_ID = 5;


    useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                const [bookingResponse, profileResponse] = await Promise.all([
                    fetch(`/api/bookings/${bookingId}`),
                    fetch('/api/auth/me'),
                ]);

                const dataBooking = await bookingResponse.json();
                const meData = await profileResponse.json();

                if (cancelled) return;

                if (!bookingResponse.ok || !profileResponse.ok) {
                    setError(true);
                    return;
                }

                setProfile(meData.profile ?? null);
                setUserEmail(meData.user?.email ?? '');
                setBookingData(dataBooking.booking ?? null);


            } catch {
                if (!cancelled) setError(true);
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        }

        load();

        return () => {
            cancelled = true;
        };
    }, [bookingId]);

    function closeCancelModal() {
        setCancelModalOpen(false);
    }

    // Loads the refund percentage the user would get right now, then
    // opens the confirmation modal.
    async function openCancelModal() {
        setConfirmInput('');
        setCancelError('');
        setCancelSuccess(false);
        setCancelInfo(null);
        setCancelModalOpen(true);
        setCancelLoading(true);

        try {
            const response = await fetch(`/api/booking/cancellation/${bookingId}`);
            const data = (await response
                .json()
                .catch(() => null)) as (CancellationInfo & { error?: string }) | null;

            if (!response.ok || !data) {
                setCancelError(
                    data?.error ??
                    t('induvidual_booking_page.cancellation_modal.load_failed')
                );
                return;
            }

            setCancelInfo(data);
        } catch {
            setCancelError(t('induvidual_booking_page.cancellation_modal.load_failed'));
        } finally {
            setCancelLoading(false);
        }
    }

    async function handleConfirmCancellation() {
        setCancelError('');
        setConfirmLoading(true);

        try {
            const response = await fetch(`/api/booking/cancellation/${bookingId}`, {
                method: 'POST',
            });
            const data = await response.json().catch(() => null);

            if (!response.ok) {
                setCancelError(
                    data?.error ??
                    t('induvidual_booking_page.cancellation_modal.error')
                );
                return;
            }

            setCancelSuccess(true);
        } catch {
            setCancelError(t('induvidual_booking_page.cancellation_modal.error'));
        } finally {
            setConfirmLoading(false);
        }
    }

    // Close on Escape and lock body scroll while the modal is open.
    useEffect(() => {
        if (!cancelModalOpen) return;

        function handleEscape(event: KeyboardEvent) {
            if (event.key === 'Escape') closeCancelModal();
        }

        document.addEventListener('keydown', handleEscape);

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = previousOverflow;
        };
    }, [cancelModalOpen]);

    const allCharges = bookingData?.additionalCharges ?? [];

    const taxes = bookingData?.applicableTaxes ?? [];

    const rentalPackage = allCharges.find(
        (charge) => charge.categoryId === RENTAL_PACKAGE_CATEGORY_ID,
    );

    // Everything the guest added on top — unknown set, possibly empty
    const selectedExtras = allCharges.filter(
        (charge) =>
            charge.categoryId !== RENTAL_PACKAGE_CATEGORY_ID,
    );

    // Outstanding is a *string* ("770.99" / "0.00"), so compare as a number.
    // Also false while bookingData is still null (loading) — the section auto-hides.
    const hasOutstanding =
        bookingData?.outstandingBalance != null &&
        Number(bookingData.outstandingBalance.amount) !== 0;

    // Cancellations are self-service only for upcoming website bookings.
    const canCancel =
        bookingData?.platform === "rcsl_web" &&
        bookingData?.status === "open";

    // Modifications are available for the same set of bookings, but
    // close 48 hours before the pickup.
    const canModify =
        canCancel &&
        !isModificationBlocked(
            bookingData?.pickUpDate ?? '',
            bookingData?.pickUpTime ?? ''
        );

    // Online check-in stays available until it has been approved —
    // including when no check-in has been started yet (null) — but never
    // for cancelled bookings.
    const isCancelled =
        bookingData?.status?.toLowerCase().startsWith("cancel") ?? false;

    const showCheckIn =
        bookingData?.checkInStatus !== "approved" && !isCancelled;

    // The confirmation button unlocks only when the typed reference
    // matches the booking number exactly.
    const confirmMatches =
        Boolean(bookingData?.bookingNumber) &&
        confirmInput.trim() === bookingData?.bookingNumber;

    // Refund wording: "Full Refund" at 100%, "No Refund" at 0%, the raw
    // percentage for anything in between.
    const refundPhrase = cancelInfo
        ? cancelInfo.refundPercentage === 100
            ? t('induvidual_booking_page.cancellation_modal.refund_full')
            : cancelInfo.refundPercentage === 0
                ? t('induvidual_booking_page.cancellation_modal.refund_none')
                : t('induvidual_booking_page.cancellation_modal.refund_partial', {
                    percentage: cancelInfo.refundPercentage,
                })
        : '';

    const displayVehicleName = bookingData?.vehicleName
        ? bookingData.vehicleName.replace(/\s*[\(\[-]?\s*or\s+similar\s*[\)\]]?/gi, '').trim()
        : '';

    const currencySymbol = getCurrencySymbol(bookingData?.currency);

    return (
        <div className="section relative">
            <LoadingOverlay show={isLoading} />
            <div className="content-wrapper relative z-10 flex flex-col lg:flex-row gap-[1.5625rem] py-[2rem] sm:py-[3.125rem]">
                <aside className="hidden md:flex w-full shrink-0 flex-col gap-[1.5625rem] lg:w-[18.75rem]">
                    <WelcomeCard profile={profile} userEmail={userEmail} />
                    <div className="hidden lg:flex lg:flex-col gap-[1.5625rem]">
                        <BookingsNavCard />
                        <ProfileNavCard />
                        <SecurityNavCard />
                        <LogOutNavCard />
                    </div>
                </aside>

                <div className="flex flex-col p-4 sm:p-[1.5625rem] border border-[#D9D9D9] rounded-[0.625rem] w-full min-w-0">
                    <div className="flex flex-col gap-[1.5625rem] w-full">
                        <div className="flex flex-col gap-[1rem]">
                            <div className="relative flex flex-col gap-[0.625rem]">
                                <h4>{displayVehicleName}</h4>
                                <div className="group relative inline-flex items-center gap-[0.375rem] w-fit cursor-pointer">
                                    <p className="!font-medium !text-[#6B6B6B] group-hover:text-[#333] transition-colors">
                                        {t('reservation_page.vehicles_card.similar')}
                                    </p>
                                    <Info size={15} className="shrink-0 text-[#6B6B6B] group-hover:text-[#601B59] transition-colors" />

                                    {/* Hover Info Tooltip */}
                                    <div className="pointer-events-none opacity-0 invisible group-hover:opacity-100 group-hover:visible group-hover:pointer-events-auto transition-all duration-200 absolute left-0 top-[calc(100%+0.5rem)] z-50 w-[19rem] sm:w-[22rem] rounded-[0.5rem] border border-[#D9D9D9] bg-white p-[1rem] shadow-[0_0.5rem_1.5rem_rgba(0,0,0,0.12)]">
                                        <div className="absolute -top-1.5 left-3 w-3 h-3 bg-white border-t border-l border-[#D9D9D9] rotate-45" />
                                        <p className="relative !text-[0.875rem] !font-semibold !text-[#1f1f1f] mb-[0.375rem]">
                                            {t('reservation_page.vehicles_card.similar_tooltip.title')}
                                        </p>
                                        <p className="relative !text-[0.8125rem] !font-normal !text-[#555] leading-relaxed">
                                            {t('reservation_page.vehicles_card.similar_tooltip.description')}
                                        </p>
                                    </div>
                                </div>
                            </div>
                            <div className="relative flex flex-wrap items-center gap-3 sm:gap-[1.5625rem]">
                                <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                                    <img src="https://website-files.dayarathna.me/rcsl/reservation/icons/air_conditioning.png" alt="Air conditioning" className="h-[1rem] object-contain" />
                                    <p className="!text-[0.8125rem]">{bookingData?.airConditioning ? "A/C" : "NO"}</p>
                                </div>
                                <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                                    <img src="https://website-files.dayarathna.me/rcsl/reservation/icons/doors.png" alt="Doors" className="h-[1rem] object-contain" />
                                    <p className="!text-[0.8125rem]">{bookingData?.doors ?? 0}</p>
                                </div>
                                <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                                    <img src="https://website-files.dayarathna.me/rcsl/reservation/icons/seats.png" alt="Seats" className="h-[1rem] object-contain" />
                                    <p className="!text-[0.8125rem]">{bookingData?.seats ?? 0}</p>
                                </div>
                                <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                                    <img src="https://website-files.dayarathna.me/rcsl/reservation/icons/transmission.png" alt="Transmission" className="h-[1rem] object-contain" />
                                    <p className="!text-[0.8125rem]">{bookingData?.transmission === "automatic" ? "AUTO" : "MAN"}</p>
                                </div>
                                <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                                    <img src="https://website-files.dayarathna.me/rcsl/reservation/icons/suitcases.png" alt="Luggage capacity" className="h-[1rem] object-contain" />
                                    <p className="!text-[0.8125rem]">{bookingData?.luggageCapacity ?? bookingData?.bags ?? 0}</p>
                                </div>
                            </div>
                        </div>
                        <img
                            src={bookingData?.vehicleImage}
                            alt={displayVehicleName}
                            className="w-full h-[10rem] sm:h-[13rem] md:h-[16rem] shrink-0 object-contain my-2 sm:my-0"
                        />
                        <div className="w-full flex flex-col md:flex-row md:items-start justify-between gap-4">
                            <div className="flex flex-col gap-[0.3125rem]">
                                <h4>{t('booking_status_page.booking_confirmed.booking_details')}</h4>
                                <p className="font-semibold text-black">{bookingData?.bookingNumber}</p>
                                {bookingData?.status == "open" && (
                                    <p className="text-[#601B59] font-medium">{t('account_page.upcoming')}</p>
                                )}

                                {bookingData?.status == "rental" && (
                                    <p className="text-[#601B59] font-medium">{t('account_page.on_the_road.title')}</p>
                                )}
                            </div>
                            <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 sm:gap-3 md:gap-[1rem]">
                                {canModify && (
                                    <Button
                                        variant="secondary"
                                        type="button"
                                        onClick={() => router.push(`/account/booking/${bookingId}/modify`)}
                                        className="w-full sm:w-auto"
                                    >
                                        {t('induvidual_booking_page.modify_booking')}
                                    </Button>
                                )}

                                {canModify && (
                                    <Button
                                        variant="secondary"
                                        type="button"
                                        onClick={() => router.push(`/account/booking/${bookingId}/modify?start=extras`)}
                                        className="w-full sm:w-auto"
                                    >
                                        {t('induvidual_booking_page.modify_extras')}
                                    </Button>
                                )}

                                {canCancel && (
                                    <button
                                        type="button"
                                        onClick={openCancelModal}
                                        className="min-h-[2.8125rem] w-full sm:w-auto whitespace-nowrap rounded-[0.625rem] border border-red-600 bg-white px-[1.5rem] text-[1rem] font-medium text-red-600 transition-colors duration-300 hover:bg-red-600 hover:text-white cursor-pointer"
                                    >
                                        {t('induvidual_booking_page.cancel_booking')}
                                    </button>
                                )}
                            </div>
                        </div>
                        {showCheckIn && (
                            <div className="w-full flex flex-col gap-[1.5652rem] p-4 sm:p-[1.5652rem] border border-[#D9D9D9] rounded-[0.625rem]">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    <div className="gap-[0.625rem] flex flex-col flex-1">
                                        <h4>{t('navigation.menu.online_checkin')}</h4>
                                        <p>{t('online_check_in_page.description')}</p>
                                    </div>
                                    <div className="w-full sm:w-auto shrink-0">
                                        <Button
                                            variant="primary"
                                            type="button"
                                            onClick={() => router.push(`/booking/online-check-in/${bookingId}`)}
                                            className="w-full sm:w-auto"
                                        >
                                            {t('induvidual_booking_page.online_checkin')}
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="w-full flex flex-col gap-[1.5652rem] p-4 sm:p-[1.5652rem] border border-[#D9D9D9] rounded-[0.625rem]">
                            <h5>{t('induvidual_booking_page.your_trip')}</h5>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 min-h-[100px]">
                                <div className="col-span-1 flex flex-row gap-[1rem] sm:gap-[1.5652rem] items-center p-[0.625rem]">
                                    <CarFront strokeWidth={1.5} width={45} height={30} className="shrink-0 object-contain sm:w-[60px] sm:h-[35px]" />
                                    <p className="!font-medium">{displayVehicleName}</p>
                                </div>

                                <div className="col-span-1 flex flex-row gap-[1rem] sm:gap-[1.5652rem] items-center p-[0.625rem]">
                                    <MapPin strokeWidth={1.5} width={45} height={30} className="shrink-0 object-contain sm:w-[60px] sm:h-[35px]" />
                                    <div>
                                        <p className="!text-[0.8125rem]">{t('induvidual_booking_page.pick_up')}</p>
                                        <p className="!font-medium">{bookingData?.pickUpLocation}</p>
                                        <p className="!text-[0.8125rem]"> {formatDate(bookingData?.pickUpDate)} {bookingData?.pickUpTime?.slice(0, 5)} </p>
                                    </div>
                                </div>

                                <div className="col-span-1 flex flex-row gap-[1rem] sm:gap-[1.5652rem] items-center p-[0.625rem]">
                                    <CalendarDays strokeWidth={1.5} width={45} height={30} className="shrink-0 object-contain sm:w-[60px] sm:h-[35px]" />
                                    <div>
                                        <p className="!text-[0.8125rem]">{t('induvidual_booking_page.rental_duration.title')}</p>
                                        <p className="!font-medium"> {t('induvidual_booking_page.rental_duration.days', { days: bookingData?.totalDays ?? 0 })}</p>
                                    </div>
                                </div>

                                <div className="col-span-1 flex flex-row gap-[1rem] sm:gap-[1.5652rem] items-center p-[0.625rem]">
                                    <MapPin strokeWidth={1.5} width={45} height={30} className="shrink-0 object-contain sm:w-[60px] sm:h-[35px]" />
                                    <div>
                                        <p className="!text-[0.8125rem]">{t('induvidual_booking_page.return')}</p>
                                        <p className="!font-medium">{bookingData?.returnLocation}</p>
                                        <p className="!text-[0.8125rem]"> {formatDate(bookingData?.returnDate)} {bookingData?.returnTime?.slice(0, 5)} </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="w-full flex flex-col gap-[1.5652rem] p-4 sm:p-[1.5652rem] border border-[#D9D9D9] rounded-[0.625rem]">
                            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
                                {rentalPackage && (
                                    <div className="flex flex-row gap-[0.625rem] min-h-[4.6875rem] p-[0.625rem] w-full items-center">
                                        <Shield strokeWidth={1} width={45} height={30} className="shrink-0 sm:w-[60px] sm:h-[35px]" />
                                        <div>
                                            <p className="!text-[0.8125rem]"> {t('induvidual_booking_page.plan')} </p>
                                            <p className="!font-medium"> {rentalPackage.name} </p>
                                        </div>
                                    </div>
                                )}
                                <div className="flex flex-row gap-[0.625rem] min-h-[4.6875rem] p-[0.625rem] w-full items-center">
                                    <Globe strokeWidth={1} width={45} height={30} className="shrink-0 sm:w-[60px] sm:h-[35px]" />
                                    <div>
                                        <p className="!text-[0.8125rem]"> {t('induvidual_booking_page.Booked_Through')} </p>
                                        {bookingData?.platform == "rcsl_web" ? (
                                            <p className="!font-medium">Website</p>
                                        ) : (
                                            <p className="!font-medium">{bookingData?.platform}</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="w-full flex flex-col gap-[1.5652rem] p-4 sm:p-[1.5652rem] border border-[#D9D9D9] rounded-[0.625rem]">
                            <h5>{t('induvidual_booking_page.summary')}</h5>

                            <div className="w-full flex flex-row justify-between items-center">
                                <div className="flex flex-row gap-[0.9375rem] items-center">
                                    <CarFront strokeWidth={1} width={30} height={30} />

                                    <div className="flex flex-col justify-right">

                                        <p>{displayVehicleName}</p>
                                        <div className="flex flex-row gap-[0.3125rem]">
                                            <p className="!text-[0.75rem]">{currencySymbol} {formatAmount(bookingData?.vehicleDailyPrice?.amount)} / {t('reservation_page.day')}</p>
                                            <p className="!text-[0.75rem]">x</p>
                                            <p className="!text-[0.75rem]">{t('induvidual_booking_page.rental_duration.days', { days: bookingData?.totalDays ?? 0 })}</p>
                                        </div>

                                    </div>
                                </div>
                                <div className="flex flex-col justify-right">
                                    <p className="!font-medium !text-right">{currencySymbol} {formatAmount(bookingData?.vehiclePrice?.amount)}</p>
                                </div>
                            </div>


                            {rentalPackage && (
                                <div className="w-full flex flex-row justify-between items-center">
                                    <div className="flex flex-row gap-[0.9375rem] items-center">
                                        <Shield strokeWidth={1} width={30} height={30} />


                                        <div className="flex flex-col justify-right">
                                            <p>{rentalPackage.name} {t('induvidual_booking_page.plan')}</p>
                                            {rentalPackage.chargeType === "daily" ? (
                                                <div className="flex flex-row gap-[0.3125rem]">
                                                    <p className="!text-[0.75rem]">{currencySymbol} {formatAmount(rentalPackage.unitPrice)}</p>

                                                    <p className="!text-[0.75rem]">/ {t('reservation_page.day')}</p>
                                                    <p className="!text-[0.75rem]">x</p>
                                                    <p className="!text-[0.75rem]">{t('induvidual_booking_page.rental_duration.days', { days: bookingData?.totalDays ?? 0 })}</p>
                                                </div>
                                            ) : rentalPackage.chargeType === "percent" ? (
                                                <div className="flex flex-row gap-[0.3125rem]">
                                                    <p className="!text-[0.75rem]">{formatPercent(rentalPackage.unitPrice)}</p>
                                                </div>
                                            ) : (
                                                <div className="flex flex-row gap-[0.3125rem]">
                                                    <p className="!text-[0.75rem]">{currencySymbol} {formatAmount(rentalPackage.unitPrice)}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <p className="!font-medium">{currencySymbol} {formatAmount(rentalPackage.totalPrice?.amount)}</p>
                                </div>
                            )}


                            {selectedExtras.length > 0 && (
                                <div className="flex flex-col gap-[0.625rem]">

                                    <div className="flex flex-row gap-[0.9375rem] items-center">
                                        <Gift strokeWidth={1} width={30} height={30} />
                                        <p className="!font-medium">{t('reservation_page.plans_and_extras.extras')}</p>
                                    </div>

                                    {selectedExtras.map((charge) => (
                                        <div key={charge.id} className="w-full flex flex-row justify-between items-center mb-[0.3125rem]">
                                            <div className="flex flex-row gap-[0.9375rem]">
                                                <div className="w-[30px]"></div>


                                                <div className="flex flex-col justify-right">
                                                    <p className="">{charge.quantity} x {charge.name}</p>
                                                    {charge.chargeType === "daily" ? (
                                                        <div className="flex flex-row gap-[0.3125rem]">
                                                            <p className="!text-[0.75rem]">{currencySymbol} {formatAmount(charge.unitPrice)}</p>
                                                            <p className="!text-[0.75rem]">/ {t('reservation_page.day')}</p>
                                                            <p className="!text-[0.75rem]">x</p>
                                                            <p className="!text-[0.75rem]">{t('induvidual_booking_page.rental_duration.days', { days: bookingData?.totalDays ?? 0 })}</p>
                                                        </div>
                                                    ) : charge.chargeType === "percent" ? (
                                                        <div className="flex flex-row gap-[0.3125rem]">
                                                            <p className="!text-[0.75rem]">{formatPercent(charge.unitPrice)}</p>
                                                        </div>
                                                    ) : (
                                                        <div className="flex flex-row gap-[0.3125rem]">
                                                            <p className="!text-[0.75rem]">{currencySymbol} {formatAmount(charge.unitPrice)}</p>
                                                        </div>
                                                    )}
                                                </div>


                                            </div>
                                            <p className="!font-medium">{currencySymbol} {formatAmount(charge.totalPrice?.amount)}</p>
                                        </div>

                                    ))}


                                </div>
                            )}

                            {taxes.length > 0 && (
                                <div className="flex flex-col gap-[0.625rem]">

                                    <div className="flex flex-row gap-[0.9375rem] items-center">
                                        <BadgeDollarSign strokeWidth={1} width={30} height={30} />
                                        <p className="!font-medium">{t('reservation_page.applicable_taxes')}</p>
                                    </div>

                                    {taxes.map((tax, index) => (
                                        <div key={index} className="w-full flex flex-row justify-between items-center">
                                            <div className="flex flex-row gap-[0.9375rem]">
                                                <div className="w-[30px]"></div>
                                                <p className="!text-[0.875rem]">{tax.name}</p>
                                            </div>
                                            <p className="!font-medium">{currencySymbol} {formatAmount(tax.totalAmount?.amount)}</p>
                                        </div>

                                    ))}


                                </div>
                            )}

                            <div className="h-[1px] w-full bg-[#D9D9D9]"></div>

                            <div className="w-full flex flex-row justify-between items-center">
                                <p className="!text-[1.125rem] !font-medium">{t('reservation_page.total')}</p>
                                <p className="!text-[1.125rem] !font-medium">{currencySymbol} {formatAmount(bookingData?.totalAmount?.amount)}</p>
                            </div>

                        </div>


                        {hasOutstanding && (
                            <div className="w-full flex flex-col gap-[1.5652rem] p-4 sm:p-[1.5652rem] border border-[#D9D9D9] rounded-[0.625rem]">
                                <div className="w-full flex flex-row items-center justify-between text-center gap-1 sm:gap-2">
                                    {/* Total Amount */}
                                    <div className="flex flex-1 flex-col items-center gap-[0.375rem] sm:gap-[0.625rem]">
                                        <p className="!text-[0.6875rem] sm:!text-[0.8125rem]">{t('induvidual_booking_page.total_amount')}</p>
                                        <p className="!font-medium !text-[0.8125rem] sm:!text-[1rem]">{currencySymbol} {formatAmount(bookingData?.totalAmount?.amount)}</p>
                                    </div>

                                    <p className="!font-medium text-[#6B6B6B]">-</p>

                                    {/* Paid */}
                                    <div className="flex flex-1 flex-col items-center gap-[0.375rem] sm:gap-[0.625rem]">
                                        <p className="!text-[0.6875rem] sm:!text-[0.8125rem]">{t('induvidual_booking_page.paid')}</p>
                                        <p className="!font-medium !text-[0.8125rem] sm:!text-[1rem]">{currencySymbol} {formatAmount(bookingData?.totalPaid?.amount)}</p>
                                    </div>

                                    <p className="!font-medium text-[#6B6B6B]">=</p>

                                    {/* Outstanding */}
                                    <div className="flex flex-1 flex-col items-center gap-[0.375rem] sm:gap-[0.625rem]">
                                        <p className="!text-[0.6875rem] sm:!text-[0.8125rem]">{t('induvidual_booking_page.outstanding_balance')}</p>
                                        <p className="!font-medium !text-[0.8125rem] sm:!text-[1rem] text-[#601B59]">{currencySymbol} {formatAmount(bookingData?.outstandingBalance?.amount)}</p>
                                    </div>
                                </div>
                            </div>
                        )}

                    </div>
                </div>
            </div>

            {cancelModalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-[1.25rem]"
                    onClick={closeCancelModal}
                >
                    <div
                        className="relative w-full max-w-[28rem] rounded-[0.625rem] bg-white p-5 sm:p-[2.1875rem]"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={closeCancelModal}
                            aria-label="Close"
                            className="absolute right-[1.25rem] top-[1.25rem] text-[#666] transition-colors hover:text-black"
                        >
                            <X size={20} strokeWidth={2} />
                        </button>

                        {cancelSuccess ? (
                            <div className="flex flex-col items-center gap-[0.9375rem] text-center">
                                <h4>{t('induvidual_booking_page.cancellation_modal.success_title')}</h4>
                                <p className="max-w-[21rem]">{t('induvidual_booking_page.cancellation_modal.success_description')}</p>
                                <button
                                    type="button"
                                    onClick={() => router.push('/account')}
                                    className="min-h-[2.8125rem] w-fit whitespace-nowrap rounded-[0.625rem] border border-red-600 bg-white px-[1.875rem] text-[1rem] font-medium text-red-600 transition-colors duration-300 hover:bg-red-600 hover:text-white"
                                >
                                    {t('induvidual_booking_page.cancellation_modal.back_to_bookings')}
                                </button>
                            </div>
                        ) : (
                            <div className="flex w-full flex-col gap-[0.9375rem]">
                                <h4>{t('induvidual_booking_page.cancellation_modal.title')}</h4>

                                {cancelLoading && (
                                    <p>{t('common.please_wait')}</p>
                                )}

                                {!cancelLoading && cancelError && !cancelInfo && (
                                    <p className="text-red-600">{cancelError}</p>
                                )}

                                {!cancelLoading && cancelInfo && (
                                    <>
                                        <p className="max-w-[21rem]">
                                            {t('induvidual_booking_page.cancellation_modal.refund_notice', {
                                                refund: refundPhrase,
                                            })}
                                        </p>

                                        <div className="flex flex-col gap-[0.3125rem]">
                                            <p className="!text-[0.8125rem]">{t('induvidual_booking_page.cancellation_modal.booking_number')}</p>
                                            <p className="!font-medium">{bookingData?.bookingNumber}</p>
                                        </div>

                                        <p className="!text-[0.8125rem]">{t('induvidual_booking_page.cancellation_modal.confirm_prompt')}</p>

                                        <input
                                            type="text"
                                            value={confirmInput}
                                            onChange={(event) => setConfirmInput(event.target.value)}
                                            placeholder={t('induvidual_booking_page.cancellation_modal.booking_number_placeholder')}
                                            className="h-[2.625rem] w-full rounded-[0.3125rem] border border-[#D9D9D9] p-[0.625rem]"
                                        />

                                        {cancelError && (
                                            <p className="text-red-600">{cancelError}</p>
                                        )}

                                        <button
                                            type="button"
                                            onClick={handleConfirmCancellation}
                                            disabled={!confirmMatches || confirmLoading}
                                            className="min-h-[2.8125rem] rounded-[0.625rem] border border-red-600 bg-red-600 px-[1.875rem] text-[1rem] font-medium text-white transition-colors duration-300 hover:bg-white hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {confirmLoading
                                                ? t('common.please_wait')
                                                : t('induvidual_booking_page.cancellation_modal.confirm')}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={closeCancelModal}
                                            disabled={confirmLoading}
                                            className="min-h-[2.8125rem] rounded-[0.625rem] border border-[#D9D9D9] bg-white px-[1.875rem] text-[1rem] font-medium text-black transition-colors duration-300 hover:bg-[#F5F5F5] disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {t('induvidual_booking_page.cancellation_modal.keep_booking')}
                                        </button>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}

        </div>
    )

}