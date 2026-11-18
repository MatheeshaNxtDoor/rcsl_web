'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';

import { useCurrency } from '@/context/CurrencyContext';
import type { Step } from './types';

type StepsWidgetProps = {
    currentStep: Step;
    pickUpLocationName: string | null;
    dropOffLocationName: string | null;
    pickUpDateTime: string;
    dropOffDateTime: string;
    vehicleName: string | null;
    vehicleTotalPrice: number | null;
    selectedPackageKey: string | null;
    planTotalPrice: number | null;
    extrasQuantity: number;
    extrasTotalPrice: number;
    grandTotalPrice: number;
    appliedSavings: { currency: string; amount: number } | null;
    onNavigate: (step: Step) => void;
};

// Card number -> the flow step it navigates to
const CARD_STEPS: Record<number, Step> = {
    1: 'date-selection',
    2: 'select-vehicle',
    3: 'extras',
    4: 'finalize-kyc',
};

// Maps the flow's step to the widget's 1-4 card numbering
function activeCardNumber(step: Step): number {
    switch (step) {
        case 'date-selection':
            return 1;
        case 'select-vehicle':
            return 2;
        case 'extras':
            return 3;
        case 'finalize-kyc':
        case 'finalize-payment':
            return 4;
    }
}

function StepBadge({ number, isActive }: { number: number; isActive: boolean }) {
    return (
        <div
            className={`min-h-[1.1875rem] min-w-[1.1875rem] flex items-center justify-center rounded-[0.25rem] ${
                isActive ? 'bg-[#761B6F]' : 'bg-[#B1B1B1]'
            }`}
        >
            <p className="!font-medium !text-white text-xs">{number}</p>
        </div>
    );
}

export default function StepsWidget({
    currentStep,
    pickUpLocationName,
    dropOffLocationName,
    pickUpDateTime,
    dropOffDateTime,
    vehicleName,
    vehicleTotalPrice,
    selectedPackageKey,
    planTotalPrice,
    extrasQuantity,
    extrasTotalPrice,
    grandTotalPrice,
    appliedSavings,
    onNavigate,
}: StepsWidgetProps) {
    const t = useTranslations('');
    const { formatCurrency } = useCurrency();
    const activeCard = activeCardNumber(currentStep);

    const mobileSliderRef = useRef<HTMLDivElement>(null);
    const [visibleCard, setVisibleCard] = useState<number>(activeCard);

    // A card is clickable only when it points to a PREVIOUS step
    const isNavigable = (cardNumber: number) => cardNumber < activeCard;

    // Smoothly slide to a card by index (1-indexed)
    const scrollToCard = (cardNumber: number, smooth = true) => {
        if (!mobileSliderRef.current) return;
        const container = mobileSliderRef.current;
        const cardWidth = container.clientWidth;
        container.scrollTo({
            left: (cardNumber - 1) * cardWidth,
            behavior: smooth ? 'smooth' : 'auto',
        });
        setVisibleCard(cardNumber);
    };

    // When active step changes in the reservation flow, auto-slide to it
    useEffect(() => {
        scrollToCard(activeCard, true);
    }, [activeCard]);

    // Update active visible dot when user manually swipes
    const handleScroll = () => {
        if (!mobileSliderRef.current) return;
        const container = mobileSliderRef.current;
        const cardWidth = container.clientWidth;
        if (cardWidth > 0) {
            const index = Math.round(container.scrollLeft / cardWidth) + 1;
            const clamped = Math.max(1, Math.min(4, index));
            if (clamped !== visibleCard) {
                setVisibleCard(clamped);
            }
        }
    };

    // Re-align on window resize
    useEffect(() => {
        const handleResize = () => {
            if (!mobileSliderRef.current) return;
            const cardWidth = mobileSliderRef.current.clientWidth;
            mobileSliderRef.current.scrollTo({
                left: (visibleCard - 1) * cardWidth,
                behavior: 'auto',
            });
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [visibleCard]);

    const desktopCardClassName = (cardNumber: number) =>
        `rounded-[0.625rem] border flex flex-col justify-between gap-[1.25rem] p-[0.625rem] transition-colors ${
            isNavigable(cardNumber)
                ? 'cursor-pointer border-[#D9D9D9] hover:border-[#761B6F]/60'
                : 'border-[#D9D9D9]'
        }`;

    const mobileCardClassName = (cardNumber: number) =>
        `w-full rounded-[0.625rem] border p-4 bg-white flex flex-col justify-between gap-3 min-h-[6.5rem] transition-all shadow-xs ${
            isNavigable(cardNumber)
                ? 'cursor-pointer border-[#D9D9D9] active:border-[#761B6F]'
                : activeCard === cardNumber
                ? 'border-[#761B6F]/50 ring-1 ring-[#761B6F]/20'
                : 'border-[#D9D9D9]'
        }`;

    return (
        <div className="w-full min-w-0">
            {/* ========================================================= */}
            {/* MOBILE & TABLET: Full width 100% per card, 400% parent track */}
            {/* ========================================================= */}
            <div className="block md:hidden w-full">
                <div
                    ref={mobileSliderRef}
                    onScroll={handleScroll}
                    className="w-full overflow-x-auto snap-x snap-mandatory scroll-smooth touch-pan-x [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                >
                    <div className="flex w-[400%]">
                        {/* 1 — Rental Location And Dates (without titles) */}
                        <div className="w-1/4 shrink-0 snap-start snap-always px-1">
                            <div
                                onClick={() => isNavigable(1) && onNavigate(CARD_STEPS[1])}
                                className={mobileCardClassName(1)}
                            >
                                <div className="flex items-center gap-[0.625rem]">
                                    <StepBadge number={1} isActive={activeCard === 1} />
                                    <p className="!font-medium">
                                        {t('reservation_page.reservation_widget.rental_location_and_dates.title')}
                                    </p>
                                </div>

                                <div className="grid grid-cols-2 gap-3 pt-1">
                                    <div className="flex min-w-0 flex-col">
                                        <p className="!font-medium truncate text-sm text-gray-900">{pickUpLocationName}</p>
                                        <p className="!text-[0.8125rem] text-[#6B6B6B]">{pickUpDateTime}</p>
                                    </div>
                                    <div className="flex min-w-0 flex-col">
                                        <p className="!font-medium truncate text-sm text-gray-900">{dropOffLocationName}</p>
                                        <p className="!text-[0.8125rem] text-[#6B6B6B]">{dropOffDateTime}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 2 — Vehicle */}
                        <div className="w-1/4 shrink-0 snap-start snap-always px-1">
                            <div
                                onClick={() => isNavigable(2) && onNavigate(CARD_STEPS[2])}
                                className={mobileCardClassName(2)}
                            >
                                <div className="flex items-center gap-[0.625rem]">
                                    <StepBadge number={2} isActive={activeCard === 2} />
                                    <p className="!font-medium">
                                        {t('reservation_page.reservation_widget.vehicle.title')}
                                    </p>
                                </div>

                                {vehicleName ? (
                                    <div className="flex flex-col pt-1">
                                        <p className="!font-medium text-sm text-gray-900">{vehicleName}</p>
                                        {vehicleTotalPrice !== null && (
                                            <p className="!text-[0.8125rem] text-[#6B6B6B]">
                                                {formatCurrency(vehicleTotalPrice)}
                                            </p>
                                        )}
                                    </div>
                                ) : (
                                    <div className="pt-1">
                                        <p className="!text-[0.8125rem] text-[#6B6B6B]">
                                            {t('reservation_page.reservation_widget.vehicle.description')}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* 3 — Plan and Extras */}
                        <div className="w-1/4 shrink-0 snap-start snap-always px-1">
                            <div
                                onClick={() => isNavigable(3) && onNavigate(CARD_STEPS[3])}
                                className={mobileCardClassName(3)}
                            >
                                <div className="flex items-center gap-[0.625rem]">
                                    <StepBadge number={3} isActive={activeCard === 3} />
                                    <p className="!font-medium">
                                        {t('reservation_page.reservation_widget.insuarance_and_extras.title')}
                                    </p>
                                </div>

                                {selectedPackageKey ? (
                                    <div className="grid grid-cols-2 gap-3 pt-1">
                                        <div className="flex min-w-0 flex-col">
                                            <p className="!font-medium truncate text-sm text-gray-900">
                                                {t(`reservation_page.plans_and_extras.plan_names.${selectedPackageKey}`)}
                                            </p>
                                            {planTotalPrice !== null && (
                                                <p className="!text-[0.8125rem] text-[#6B6B6B]">
                                                    {formatCurrency(planTotalPrice)}
                                                </p>
                                            )}
                                        </div>

                                        {extrasQuantity > 0 && (
                                            <div className="flex min-w-0 flex-col">
                                                <p className="!font-medium text-sm text-gray-900">
                                                    {t('reservation_page.extras_count', { count: extrasQuantity })}
                                                </p>
                                                <p className="!text-[0.8125rem] text-[#6B6B6B]">
                                                    {formatCurrency(extrasTotalPrice)}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="pt-1">
                                        <p className="!text-[0.8125rem] text-[#6B6B6B]">
                                            {t('reservation_page.reservation_widget.insuarance_and_extras.description')}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* 4 — Review */}
                        <div className="w-1/4 shrink-0 snap-start snap-always px-1">
                            <div className={mobileCardClassName(4)}>
                                <div className="flex items-center gap-[0.625rem]">
                                    <StepBadge number={4} isActive={activeCard === 4} />
                                    <p className="!font-medium">
                                        {t('reservation_page.reservation_widget.review')}
                                    </p>
                                </div>

                                {vehicleName ? (
                                    <div className="flex flex-col pt-1">
                                        <p className="!text-[0.8125rem] text-[#6B6B6B]">
                                            {t('reservation_page.total_price')}
                                        </p>
                                        <p className="!font-medium text-sm text-gray-900">{formatCurrency(grandTotalPrice)}</p>
                                        {appliedSavings && (
                                            <p className="!text-[0.8125rem] !font-medium text-[#761B6F]">
                                                {t('reservation_page.you_save')}{' '}
                                                {formatCurrency(appliedSavings.amount)}
                                            </p>
                                        )}
                                    </div>
                                ) : (
                                    <div className="pt-1">
                                        <p className="!text-[0.8125rem] text-[#6B6B6B]">
                                            {t('reservation_page.reservation_widget.review')}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Step indicator pagination dots */}
                <div className="flex justify-center items-center gap-1.5 pt-2">
                    {[1, 2, 3, 4].map((stepNum) => (
                        <button
                            key={stepNum}
                            type="button"
                            onClick={() => scrollToCard(stepNum)}
                            className={`h-1.5 rounded-full transition-all duration-300 ${
                                visibleCard === stepNum
                                    ? 'w-5 bg-[#761B6F]'
                                    : 'w-1.5 bg-[#D9D9D9]'
                            }`}
                            aria-label={`Step ${stepNum}`}
                        />
                    ))}
                </div>
            </div>

            {/* ========================================================= */}
            {/* DESKTOP: 12-column Grid Layout (unchanged)                */}
            {/* ========================================================= */}
            <div className="hidden md:grid md:grid-cols-12 md:gap-[1.5652rem] md:min-h-[9.375rem]">
                {/* 1 — Rental Location And Dates (always known from the URL) */}
                <div
                    onClick={() => isNavigable(1) && onNavigate(CARD_STEPS[1])}
                    className={`md:col-span-4 ${desktopCardClassName(1)}`}
                >
                    <div className="flex items-center justify-start gap-[0.625rem] whitespace-nowrap">
                        <StepBadge number={1} isActive={activeCard === 1} />
                        <p className="!font-medium">
                            {t('reservation_page.reservation_widget.rental_location_and_dates.title')}
                        </p>
                    </div>

                    <div className="flex gap-[1.25rem]">
                        <div className="flex min-w-0 flex-1 flex-col">
                            <p className="!text-[0.8125rem] text-[#6B6B6B]">
                                {t('reservation_page.reservation_widget.rental_location_and_dates.pick_up')}
                            </p>
                            <p className="!font-medium truncate">{pickUpLocationName}</p>
                            <p className="!text-[0.8125rem] text-[#6B6B6B]">{pickUpDateTime}</p>
                        </div>

                        <div className="flex min-w-0 flex-1 flex-col">
                            <p className="!text-[0.8125rem] text-[#6B6B6B]">
                                {t('reservation_page.reservation_widget.rental_location_and_dates.drop_off')}
                            </p>
                            <p className="!font-medium truncate">{dropOffLocationName}</p>
                            <p className="!text-[0.8125rem] text-[#6B6B6B]">{dropOffDateTime}</p>
                        </div>
                    </div>
                </div>

                {/* 2 — Vehicle */}
                <div
                    onClick={() => isNavigable(2) && onNavigate(CARD_STEPS[2])}
                    className={`md:col-span-3 ${desktopCardClassName(2)}`}
                >
                    <div className="flex items-center justify-start gap-[0.625rem] whitespace-nowrap">
                        <StepBadge number={2} isActive={activeCard === 2} />
                        <p className="!font-medium">
                            {t('reservation_page.reservation_widget.vehicle.title')}
                        </p>
                    </div>

                    {vehicleName ? (
                        <div className="flex flex-col">
                            <p className="!font-medium">{vehicleName}</p>
                            {vehicleTotalPrice !== null && (
                                <p className="!text-[0.95rem] text-[#6B6B6B]">
                                    {formatCurrency(vehicleTotalPrice)}
                                </p>
                            )}
                        </div>
                    ) : (
                        <div>
                            <p>{t('reservation_page.reservation_widget.vehicle.description')}</p>
                        </div>
                    )}
                </div>

                {/* 3 — Plan and Extras */}
                <div
                    onClick={() => isNavigable(3) && onNavigate(CARD_STEPS[3])}
                    className={`md:col-span-3 ${desktopCardClassName(3)}`}
                >
                    <div className="flex items-center justify-start gap-[0.625rem] whitespace-nowrap">
                        <StepBadge number={3} isActive={activeCard === 3} />
                        <p className="!font-medium">
                            {t('reservation_page.reservation_widget.insuarance_and_extras.title')}
                        </p>
                    </div>

                    {selectedPackageKey ? (
                        <div className="flex gap-[1.25rem]">
                            <div className="flex min-w-0 flex-1 flex-col">
                                <p className="!font-medium truncate">
                                    {t(
                                        `reservation_page.plans_and_extras.plan_names.${selectedPackageKey}`
                                    )}
                                </p>
                                {planTotalPrice !== null && (
                                    <p className="!text-[0.95rem] text-[#6B6B6B]">
                                        {formatCurrency(planTotalPrice)}
                                    </p>
                                )}
                            </div>

                            {extrasQuantity > 0 && (
                                <div className="flex min-w-0 flex-1 flex-col">
                                    <p className="!font-medium">
                                        {t('reservation_page.extras_count', {
                                            count: extrasQuantity,
                                        })}
                                    </p>
                                    <p className="!text-[0.95rem] text-[#6B6B6B]">
                                        {formatCurrency(extrasTotalPrice)}
                                    </p>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div>
                            <p>
                                {t(
                                    'reservation_page.reservation_widget.insuarance_and_extras.description'
                                )}
                            </p>
                        </div>
                    )}
                </div>

                {/* 4 — Review */}
                <div className={`md:col-span-2 ${desktopCardClassName(4)}`}>
                    <div className="flex items-center justify-start gap-[0.625rem] whitespace-nowrap">
                        <StepBadge number={4} isActive={activeCard === 4} />
                        <p className="!font-medium">
                            {t('reservation_page.reservation_widget.review')}
                        </p>
                    </div>

                    {vehicleName && (
                        <div className="flex flex-col">
                            <p className="!text-[0.8125rem] text-[#6B6B6B]">
                                {t('reservation_page.total_price')}
                            </p>
                            <p className="!font-medium">{formatCurrency(grandTotalPrice)}</p>
                            {appliedSavings && (
                                <p className="!text-[0.8125rem] !font-medium text-[#761B6F]">
                                    {t('reservation_page.you_save')}{' '}
                                    {formatCurrency(appliedSavings.amount)}
                                </p>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
