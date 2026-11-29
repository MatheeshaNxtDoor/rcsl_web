'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import {
    Car,
    Gift,
    Receipt,
    ShieldCheck,
    Info,
    X,
    MapPin,
    FileText,
    Plane,
    Phone,
    ChevronDown,
    Globe,
    Clock,
} from 'lucide-react';

import Button from '@/components/common/Button';
import { formatPrice } from '@/lib/format-price';
import { useCurrency } from '@/context/CurrencyContext';
import type { FleetLocation } from '@/lib/hq-api/location-fetcher';
import type {
    SelectedPlanPricing,
    SummaryExtraRow,
    SummaryTaxRow,
    Vehicle,
} from './types';

const COMPANY_PHONE_NUMBER = '+94 70 222 7219';

type SummaryCardProps = {
    vehicle: Vehicle | null;
    planPricing: SelectedPlanPricing | null;
    taxes: SummaryTaxRow[];
    totalPrice: number;
    rentalDays: number;
    extras: SummaryExtraRow[];
    pickupLocation?: FleetLocation | null;
    dropoffLocation?: FleetLocation | null;
    pickupDate?: string;
    dropoffDate?: string;
    pickupTime?: string;
    dropoffTime?: string;
    limitedMileage?: boolean;
    /** When omitted, the CTA button is not rendered (read-only summary). */
    onContinue?: () => void;
    /** Coupon field is rendered only when all three are provided. */
    couponCode?: string;
    couponStatus?: 'idle' | 'validating' | 'applied';
    couponError?: string;
    appliedDiscountNames?: string[];
    /** Coupon savings, displayed as a "You Save" row (prices stay original). */
    appliedSavings?: { currency: string; amount: number } | null;
    onCouponCodeChange?: (value: string) => void;
    onApplyCoupon?: () => void;
    onRemoveCoupon?: () => void;
};

// Formats "2026-11-22" + "09:00:00" -> "Sun 22 Nov · 09:00"
function formatTimelineDate(dateStr?: string, timeStr?: string, locale = 'en') {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length < 3) return dateStr;
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const d = new Date(year, month, day);

    if (isNaN(d.getTime())) return dateStr;

    const localeMap: Record<string, string> = {
        ru: 'ru-RU',
        fr: 'fr-FR',
        de: 'de-DE',
        tr: 'tr-TR',
        zh: 'zh-CN',
        hi: 'hi-IN',
        ja: 'ja-JP',
        it: 'it-IT',
        pl: 'pl-PL',
    };
    const loc = localeMap[locale] || 'en-US';
    const weekday = d.toLocaleDateString(loc, { weekday: 'short' });
    const monthName = d.toLocaleDateString(loc, { month: 'short' });
    const dayNum = d.getDate();

    let timeFormatted = '';
    if (timeStr) {
        const timeParts = timeStr.split(':');
        if (timeParts.length >= 2) {
            timeFormatted = `${timeParts[0].padStart(2, '0')}:${timeParts[1].padStart(2, '0')}`;
        } else {
            timeFormatted = timeStr;
        }
    }

    const capWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
    const capMonth = monthName.charAt(0).toUpperCase() + monthName.slice(1);

    return `${capWeekday} ${dayNum} ${capMonth}${timeFormatted ? ` · ${timeFormatted}` : ''}`;
}

export default function SummaryCard({
    vehicle,
    planPricing,
    taxes,
    totalPrice,
    rentalDays,
    extras,
    pickupLocation,
    dropoffLocation,
    pickupDate,
    dropoffDate,
    pickupTime,
    dropoffTime,
    limitedMileage,
    onContinue,
    couponCode,
    couponStatus = 'idle',
    couponError,
    appliedDiscountNames = [],
    appliedSavings = null,
    onCouponCodeChange,
    onApplyCoupon,
    onRemoveCoupon,
}: SummaryCardProps) {
    const t = useTranslations('');
    const locale = useLocale();
    const { formatCurrency, selectedCurrency } = useCurrency();
    const searchParams = useSearchParams();

    const [instructionModal, setInstructionModal] = useState<'pickup' | 'dropoff' | null>(null);
    const [isDepositExpanded, setIsDepositExpanded] = useState(false);

    // Compute the security deposit for the selected plan/package
    const selectedSecurityDeposit = (() => {
        if (!vehicle?.security_deposits) return null;
        if (planPricing?.packageKey) {
            const key = planPricing.packageKey.toLowerCase();
            if (vehicle.security_deposits[key] !== undefined) return vehicle.security_deposits[key];
            const found = Object.entries(vehicle.security_deposits).find(([k]) => k.toLowerCase() === key);
            if (found) return found[1];
        }
        if (vehicle.security_deposits['standard'] !== undefined) return vehicle.security_deposits['standard'];
        const firstVal = Object.values(vehicle.security_deposits)[0];
        return firstVal !== undefined ? firstVal : null;
    })();

    // Resolve date, time, and location names with URL query fallbacks
    const effectivePickupDate = pickupDate || searchParams.get('pick_up_date') || '';
    const effectiveDropoffDate = dropoffDate || searchParams.get('drop_off_date') || '';
    const effectivePickupTime = pickupTime || searchParams.get('pick_up_time') || '';
    const effectiveDropoffTime = dropoffTime || searchParams.get('drop_off_time') || '';

    const formattedPickupDate =
        formatTimelineDate(effectivePickupDate, effectivePickupTime, locale) || 'Sun 22 Nov · 09:00';
    const formattedDropoffDate =
        formatTimelineDate(effectiveDropoffDate, effectiveDropoffTime, locale) || 'Fri 4 Dec · 21:00';

    const isLimited = limitedMileage ?? (searchParams.get('limited_mileage') === 'true');

    const pickupLocName =
        pickupLocation?.name ||
        searchParams.get('pick_up_location_name') ||
        'Bandaranaike International Airport';

    const dropoffLocName =
        dropoffLocation?.name ||
        searchParams.get('drop_off_location_name') ||
        pickupLocName;

    return (
        <div className="w-full lg:col-span-2">
            <div className="flex w-full flex-col gap-[1.25rem] rounded-[0.625rem] border border-[#D9D9D9] p-[1.25rem] bg-white">
                <h4>{t('reservation_page.summary')}</h4>

                {vehicle && (
                    <div className="flex flex-col gap-[0.625rem]">
                        <div className="flex items-center justify-between gap-2">
                            <h5>{vehicle.name}</h5>
                            {isLimited && (
                                <span className="rounded-full bg-[#761B6F]/10 px-2.5 py-0.5 text-xs font-semibold text-[#761B6F]">
                                    {t('reservation_page.vehicles_card.limited_mileage')}
                                    {vehicle.dailyDistanceLimit > 0 ? ` (${vehicle.dailyDistanceLimit * (rentalDays || 1)} KM)` : ''}
                                </span>
                            )}
                        </div>

                        {/* Similar Model Tooltip */}
                        <div className="group relative inline-flex items-center gap-[0.375rem] w-fit cursor-pointer">
                            <p className="!font-medium !text-[#6B6B6B] group-hover:text-[#333] transition-colors">
                                {t('reservation_page.vehicles_card.similar')}
                            </p>
                            <Info size={15} className="shrink-0 text-[#6B6B6B] group-hover:text-[#601B59] transition-colors" />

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

                        {/* Vehicle Specs Icons */}
                        <div className="relative flex flex-wrap items-center gap-3 sm:gap-[1.5625rem]">
                            <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                                <img src="https://website-files.dayarathna.me/rcsl/reservation/icons/air_conditioning.png" alt="Air conditioning" className="h-[1rem] object-contain" />
                                <p className="!text-[0.8125rem]">{vehicle.airConditioning ? "A/C" : "NO"}</p>
                            </div>
                            <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                                <img src="https://website-files.dayarathna.me/rcsl/reservation/icons/doors.png" alt="Doors" className="h-[1rem] object-contain" />
                                <p className="!text-[0.8125rem]">{vehicle.doors}</p>
                            </div>
                            <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                                <img src="https://website-files.dayarathna.me/rcsl/reservation/icons/seats.png" alt="Seats" className="h-[1rem] object-contain" />
                                <p className="!text-[0.8125rem]">{vehicle.seats}</p>
                            </div>
                            <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                                <img src="https://website-files.dayarathna.me/rcsl/reservation/icons/transmission.png" alt="Transmission" className="h-[1rem] object-contain" />
                                <p className="!text-[0.8125rem]">{vehicle.transmission === "automatic" ? "AUTO" : "MAN"}</p>
                            </div>
                            <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                                <img src="https://website-files.dayarathna.me/rcsl/reservation/icons/suitcases.png" alt="Luggage capacity" className="h-[1rem] object-contain" />
                                <p className="!text-[0.8125rem]">{vehicle.luggageCapacity}</p>
                            </div>
                        </div>

                        {/* Vehicle Image */}
                        <div className="flex items-center justify-center py-[0.5rem]">
                            <img
                                src={vehicle.imageUrl}
                                alt={vehicle.name}
                                className="h-[9.875rem] object-contain"
                            />
                        </div>

                        {/* ---------------- Pick-up and drop-off Timeline Section ---------------- */}
                        <div className="flex flex-col gap-[0.875rem] pt-[1rem] border-t border-[#E5E5E5]">
                            <h5 className="font-bold text-[#1f1f1f] text-[1.0625rem] tracking-tight">
                                {t('reservation_page.pickup_and_dropoff')}
                            </h5>

                            <div className="relative flex flex-col w-full pt-[0.25rem]">
                                {/* Pick-up Row */}
                                <div className="relative flex items-start gap-[0.875rem]">
                                    <div className="flex flex-col items-center self-stretch">
                                        <div className="w-[0.8125rem] h-[0.8125rem] rounded-full border-[2px] border-[#1f1f1f] bg-white shrink-0 mt-[0.25rem] z-10" />
                                        <div className="w-[1px] bg-[#999] flex-1 my-[0.25rem]" />
                                    </div>

                                    <div className="flex flex-col pb-[1.25rem]">
                                        <span className="text-[0.875rem] text-[#333] font-normal leading-tight">
                                            {formattedPickupDate}
                                        </span>
                                        <span className="text-[0.9375rem] font-bold text-black mt-[0.3125rem] leading-snug">
                                            {pickupLocName}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setInstructionModal('pickup')}
                                            className="text-[var(--accent)] hover:text-[#4d1547] hover:underline text-[0.875rem] font-medium mt-[0.375rem] w-fit cursor-pointer text-left transition-colors"
                                        >
                                            {t('reservation_page.view_pickup_instructions')}
                                        </button>
                                    </div>
                                </div>

                                {/* Drop-off Row */}
                                <div className="relative flex items-start gap-[0.875rem]">
                                    <div className="flex flex-col items-center">
                                        <div className="w-[0.8125rem] h-[0.8125rem] rounded-full border-[2px] border-[#1f1f1f] bg-white shrink-0 mt-[0.25rem] z-10" />
                                    </div>

                                    <div className="flex flex-col">
                                        <span className="text-[0.875rem] text-[#333] font-normal leading-tight">
                                            {formattedDropoffDate}
                                        </span>
                                        <span className="text-[0.9375rem] font-bold text-black mt-[0.3125rem] leading-snug">
                                            {dropoffLocName}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setInstructionModal('dropoff')}
                                            className="text-[var(--accent)] hover:text-[#4d1547] hover:underline text-[0.875rem] font-medium mt-[0.375rem] w-fit cursor-pointer text-left transition-colors"
                                        >
                                            {t('reservation_page.view_dropoff_instructions')}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ---------------- Price Breakdown & Details ---------------- */}
                        <div className="border-t border-[#E5E5E5] pt-[0.625rem] flex flex-col gap-[0.875rem]">
                            {/* Vehicle price row */}
                            <div className="flex items-center justify-between gap-[0.625rem]">
                                <div className="flex items-center gap-[0.625rem]">
                                    <Car size={20} strokeWidth={1.5} className="shrink-0 text-[#761B6F]" />
                                    <p>{t('reservation_page.car_hire_charge')}</p>
                                </div>
                                <p>{formatCurrency(vehicle.totalPrice)}</p>
                            </div>

                            {/* Selected plan row */}
                            {planPricing?.packageKey && (
                                <div className="flex items-center justify-between gap-[0.625rem]">
                                    <div className="flex items-center gap-[0.625rem]">
                                        <ShieldCheck size={20} strokeWidth={1.5} className="shrink-0 text-[#761B6F]" />
                                        <p>{t(`reservation_page.plans_and_extras.plan_names.${planPricing.packageKey}`)}</p>
                                    </div>
                                    <p>{formatCurrency(planPricing.totalPrice.withTaxes.amount)}</p>
                                </div>
                            )}

                            {/* Selected extras */}
                            {extras.length > 0 && (
                                <div className="flex flex-col gap-[0.625rem]">
                                    <div className="flex items-center gap-[0.625rem]">
                                        <Gift size={20} strokeWidth={1.5} className="shrink-0 text-[#761B6F]" />
                                        <p>{t('reservation_page.plans_and_extras.extras')}</p>
                                    </div>

                                    {extras.map((extra) => (
                                        <div key={extra.id} className="flex items-center justify-between gap-[0.625rem] pl-[1.875rem]">
                                            <p className="text-[#6B6B6B]">
                                                {extra.quantity}x {extra.label}
                                            </p>
                                            <p>{formatCurrency(extra.amount)}</p>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Coupon savings */}
                            {appliedSavings && (
                                <div className="flex items-center justify-between gap-[0.625rem]">
                                    <p className="!font-medium text-[#761B6F]">
                                        {t('reservation_page.you_save')}
                                        {appliedDiscountNames.length > 0 && (
                                            <span className="!font-normal text-[#6B6B6B]">
                                                {' '}· {appliedDiscountNames.join(', ')}
                                            </span>
                                        )}
                                    </p>
                                    <p className="!font-medium text-[#761B6F]">
                                        −{formatCurrency(appliedSavings.amount)}
                                    </p>
                                </div>
                            )}

                            {/* Taxes 
                            {taxes.length > 0 && (
                                <div className="flex flex-col gap-[0.625rem]">
                                    <div className="flex items-center gap-[0.625rem]">
                                        <Receipt size={20} strokeWidth={1.5} className="shrink-0 text-[#761B6F]" />
                                        <p>{t('reservation_page.applicable_taxes')}</p>
                                    </div>

                                    {taxes.map((tax) => (
                                        <div key={tax.name} className="flex items-center justify-between gap-[0.625rem] pl-[1.875rem]">
                                            <p className="text-[#6B6B6B]">{tax.name}</p>
                                            <p>{formatCurrency(tax.amount)}</p>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Discount code (review steps) */}
                            {onCouponCodeChange && onApplyCoupon && (
                                <div className="flex flex-col gap-[0.625rem]">
                                    <p className="!text-[0.85rem] !font-medium text-[#6B6B6B]">
                                        {t('reservation_page.discount_code')}
                                    </p>

                                    {couponStatus === 'applied' ? (
                                        <div className="flex items-center justify-between gap-[0.625rem] rounded-[0.3125rem] border border-[#761B6F] bg-[#F4E8F3] px-[0.75rem] py-[0.625rem]">
                                            <div className="flex flex-col">
                                                <p className="!text-[0.8125rem] !font-medium text-[#761B6F]">
                                                    {t('reservation_page.coupon_applied')}
                                                </p>
                                                <p className="!text-[0.95rem] !font-semibold">
                                                    {couponCode}
                                                    {appliedDiscountNames.length > 0 && (
                                                        <span className="!font-normal text-[#6B6B6B]">
                                                            {' '}· {appliedDiscountNames.join(', ')}
                                                        </span>
                                                    )}
                                                </p>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={onRemoveCoupon}
                                                className="shrink-0 cursor-pointer !text-[0.8125rem] !font-medium text-[#761B6F] underline underline-offset-2"
                                            >
                                                {t('reservation_page.remove_coupon')}
                                            </button>
                                        </div>
                                    ) : (
                                        <>
                                            <div className="flex gap-[0.625rem]">
                                                <input
                                                    type="text"
                                                    value={couponCode ?? ''}
                                                    onChange={(event) => onCouponCodeChange(event.target.value)}
                                                    placeholder={t('reservation_page.discount_code_placeholder')}
                                                    disabled={couponStatus === 'validating'}
                                                    className="h-[2.75rem] min-w-0 flex-1 rounded-[0.3125rem] border border-[#D9D9D9] bg-white px-[0.75rem] text-base text-[#333] outline-none focus:border-[#761B6F] disabled:cursor-not-allowed disabled:bg-[#F5F5F5] disabled:text-[#999]"
                                                />

                                                <Button
                                                    variant="secondary"
                                                    type="button"
                                                    disabled={couponStatus === 'validating'}
                                                    onClick={onApplyCoupon}
                                                    className={couponStatus === 'validating' ? 'opacity-50 cursor-not-allowed' : ''}
                                                >
                                                    {t('reservation_page.apply')}
                                                </Button>
                                            </div>

                                            {couponStatus === 'validating' && (
                                                <p className="!text-[0.8125rem] text-[#6B6B6B]">
                                                    {t('reservation_page.validating_coupon')}
                                                </p>
                                            )}

                                            {couponError && (
                                                <p className="!text-[0.8125rem] text-[#8B0000]">
                                                    {couponError}
                                                </p>
                                            )}
                                        </>
                                    )}
                                </div>
                            )}

                            <div className="border-t border-[#D9D9D9]" />

                            {/* To pay at pick-up section */}
                            <div className="flex flex-col gap-[0.5rem]">
                                <p className="!font-semibold text-black">
                                    {t('reservation_page.to_pay_at_pickup')}
                                </p>

                                <div className="flex flex-col">
                                    <button
                                        type="button"
                                        onClick={() => setIsDepositExpanded((prev) => !prev)}
                                        aria-expanded={isDepositExpanded}
                                        className="flex items-center justify-between gap-[0.625rem] w-full text-left group cursor-pointer"
                                    >
                                        <div className="flex items-center gap-[0.375rem]">
                                            <span className="text-[0.875rem] text-[#333] group-hover:text-[var(--accent)] font-medium transition-colors">
                                                {t('reservation_page.security_deposit_label')}
                                            </span>
                                            <ChevronDown
                                                size={16}
                                                className={`text-[#666] group-hover:text-[var(--accent)] transition-transform duration-200 ${isDepositExpanded ? 'rotate-180 text-[var(--accent)]' : ''
                                                    }`}
                                            />
                                        </div>
                                        <span className="text-[0.875rem] font-semibold text-black">
                                            {selectedSecurityDeposit !== null && selectedSecurityDeposit !== undefined
                                                ? formatCurrency(selectedSecurityDeposit, 0)
                                                : '—'}
                                        </span>
                                    </button>

                                    {isDepositExpanded && (
                                        <div className="mt-[0.5rem] text-[0.8125rem] text-[#666] leading-relaxed bg-[#F8F9FA] p-[0.75rem] rounded-[0.375rem] border border-[#EBEBEB] animate-in fade-in duration-150">
                                            <p>{t('reservation_page.security_deposit_short_desc')}</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="border-t border-[#D9D9D9]" />

                            {/* Total row */}
                            <div className="flex items-center justify-between gap-[0.625rem]">
                                <div className="flex flex-col">
                                    <p className="!font-semibold">
                                        {t('reservation_page.vehicles_card.total_for_n_days', { days: rentalDays || 1 })}
                                    </p>
                                    <span className="text-[0.75rem] text-[#6B6B6B]">
                                        {t('reservation_page.all_taxes_included')}
                                    </span>
                                </div>
                                <div className="flex flex-col items-end">
                                    <p className="!font-semibold">{formatCurrency(totalPrice)}</p>
                                    {selectedCurrency !== 'USD' && (
                                        <span className="text-[0.75rem] text-[#6B6B6B]">
                                            ≈ USD {formatPrice(totalPrice)}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Continue CTA */}
                            {onContinue && (
                                <Button
                                    variant="primary"
                                    type="button"
                                    className="w-full"
                                    onClick={onContinue}
                                >
                                    {t('reservation_page.continue_to_review')}
                                </Button>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Instruction Modal Dialog */}
            {instructionModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-150"
                    onClick={() => setInstructionModal(null)}
                >
                    <div
                        className="relative w-full max-w-[32rem] rounded-[0.75rem] bg-white p-[1.5rem] shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div className="flex items-center justify-between pb-[1rem] border-b border-[#E5E5E5]">
                            <h4 className="text-[1.125rem] font-bold text-black">
                                {instructionModal === 'pickup'
                                    ? t('reservation_page.instructions_modal.pickup_title')
                                    : t('reservation_page.instructions_modal.dropoff_title')}
                            </h4>
                            <button
                                type="button"
                                onClick={() => setInstructionModal(null)}
                                className="p-1 rounded-full text-[#6B6B6B] hover:text-black hover:bg-[#F0F0F0] transition-colors cursor-pointer"
                                aria-label="Close"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="flex flex-col gap-[1rem] py-[1.25rem] text-[0.875rem] text-[#444] leading-relaxed">
                            <div className="flex flex-col gap-1 rounded-[0.5rem] p-[0.875rem] border border-[#D9D9D9]">
                                <span className="text-[0.75rem] font-semibold uppercase tracking-wider text-[var(--accent)]">
                                    {instructionModal === 'pickup'
                                        ? t('reservation_page.instructions_modal.pickup_location_time')
                                        : t('reservation_page.instructions_modal.dropoff_location_time')}
                                </span>
                                <span className="font-bold text-black text-[0.9375rem]">
                                    {instructionModal === 'pickup' ? pickupLocName : dropoffLocName}
                                </span>
                                <span className="text-[0.8125rem] text-[#6B6B6B]">
                                    {instructionModal === 'pickup' ? formattedPickupDate : formattedDropoffDate}
                                </span>
                            </div>

                            {instructionModal === 'pickup' ? (
                                <div className="flex flex-col gap-[1.25rem]">
                                    <div className="flex gap-[0.875rem] items-start">
                                        <MapPin size={22} className="text-[var(--accent)] shrink-0 mt-0.5" />
                                        <div>
                                            <p className="font-semibold text-black mb-0.5">
                                                {t('reservation_page.instructions_modal.meeting_point_title')}
                                            </p>
                                            <p className="text-[0.875rem] text-[#4A4A4A] leading-relaxed">
                                                {pickupLocation?.is_airport
                                                    ? t('reservation_page.instructions_modal.meeting_point_airport')
                                                    : t('reservation_page.instructions_modal.meeting_point_branch')}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex gap-[0.875rem] items-start">
                                        <FileText size={22} className="text-[var(--accent)] shrink-0 mt-0.5" />
                                        <div>
                                            <p className="font-semibold text-black mb-0.5">
                                                {t('reservation_page.instructions_modal.documents_title')}
                                            </p>
                                            <p className="text-[0.875rem] text-[#4A4A4A] leading-relaxed">
                                                {t('reservation_page.instructions_modal.documents_desc')}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex gap-[0.875rem] items-start">
                                        <Globe size={22} className="text-[var(--accent)] shrink-0 mt-0.5" />
                                        <div>
                                            <p className="font-semibold text-black mb-0.5">
                                                {t('reservation_page.instructions_modal.online_checkin_title')}
                                            </p>
                                            <p className="text-[0.875rem] text-[#4A4A4A] leading-relaxed">
                                                {pickupLocation?.is_airport
                                                    ? t('reservation_page.instructions_modal.online_checkin_airport')
                                                    : t('reservation_page.instructions_modal.online_checkin_branch')}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex gap-[0.875rem] items-start">
                                        {pickupLocation?.is_airport ? (
                                            <Plane size={22} className="text-[var(--accent)] shrink-0 mt-0.5" />
                                        ) : (
                                            <Clock size={22} className="text-[var(--accent)] shrink-0 mt-0.5" />
                                        )}
                                        <div>
                                            <p className="font-semibold text-black mb-0.5">
                                                {pickupLocation?.is_airport
                                                    ? t('reservation_page.instructions_modal.flight_delays_title')
                                                    : t('reservation_page.instructions_modal.schedule_changes_title')}
                                            </p>
                                            <p className="text-[0.875rem] text-[#4A4A4A] leading-relaxed">
                                                {pickupLocation?.is_airport
                                                    ? t('reservation_page.instructions_modal.flight_delays_desc')
                                                    : t('reservation_page.instructions_modal.schedule_changes_desc')}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-col gap-[1.25rem]">
                                    <div className="flex gap-[0.875rem] items-start">
                                        <MapPin size={22} className="text-[var(--accent)] shrink-0 mt-0.5" />
                                        <div>
                                            <p className="font-semibold text-black mb-0.5">
                                                {t('reservation_page.instructions_modal.handover_title')}
                                            </p>
                                            <p className="text-[0.875rem] text-[#4A4A4A] leading-relaxed">
                                                {t('reservation_page.instructions_modal.handover_desc')}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex gap-[0.875rem] items-start">
                                        <ShieldCheck size={22} className="text-[var(--accent)] shrink-0 mt-0.5" />
                                        <div>
                                            <p className="font-semibold text-black mb-0.5">
                                                {t('reservation_page.instructions_modal.deposit_title')}
                                            </p>
                                            <p className="text-[0.875rem] text-[#4A4A4A] leading-relaxed">
                                                {t('reservation_page.instructions_modal.deposit_desc')}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex gap-[0.875rem] items-start">
                                        <Phone size={22} className="text-[var(--accent)] shrink-0 mt-0.5" />
                                        <div>
                                            <p className="font-semibold text-black mb-0.5">
                                                {t('reservation_page.instructions_modal.running_late_title')}
                                            </p>
                                            <p className="text-[0.875rem] text-[#4A4A4A] leading-relaxed">
                                                {t('reservation_page.instructions_modal.running_late_desc')}{' '}
                                                <a href={`tel:${COMPANY_PHONE_NUMBER.replace(/\s+/g, '')}`} className="font-semibold text-black hover:text-[var(--accent)] underline transition-colors">
                                                    {COMPANY_PHONE_NUMBER}
                                                </a>
                                                .
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className="pt-[1rem] border-t border-[#E5E5E5] flex justify-end">
                            <Button
                                variant="primary"
                                type="button"
                                onClick={() => setInstructionModal(null)}
                                className="w-full sm:w-auto px-[1.5rem]"
                            >
                                {t('reservation_page.instructions_modal.got_it')}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}