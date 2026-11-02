'use client';

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Minus, Plus } from 'lucide-react';

import { useCurrency } from '@/context/CurrencyContext';
import type { ExtrasCharge } from './types';

type ExtrasSectionProps = {
    addons: ExtrasCharge[];
    selectedExtras: Record<number, number>;
    /** When > 0, this charge ID is forced/locked due to young driver age rule. */
    youngDriverForcedId?: number;
    onToggleExtra: (chargeId: number) => void;
    onQuantityChange: (chargeId: number, quantity: number) => void;
};

export default function ExtrasSection({
    addons,
    selectedExtras,
    youngDriverForcedId = 0,
    onToggleExtra,
    onQuantityChange,
}: ExtrasSectionProps) {
    const t = useTranslations('');
    const { formatCurrency } = useCurrency();

    const sortedAddons = useMemo(() => {
        return [...addons].sort((a, b) => {
            if (a.id === 20) return -1;
            if (b.id === 20) return 1;
            return 0;
        });
    }, [addons]);

    if (sortedAddons.length === 0) return null;

    return (
        <div className="flex flex-col gap-[0.75rem] w-full">
            {sortedAddons.map((charge) => {
                const quantity = selectedExtras[charge.id] ?? 0;
                const isSelected = quantity > 0;
                const isDaily = charge.chargeType === 'daily';
                const isMandatory = charge.mandatory;
                const isYoungDriverLocked =
                    youngDriverForcedId > 0 && charge.id === youngDriverForcedId;
                const isPermitCharge = charge.id === 20;
                // "Only one" charges have no quantity stepper
                const isOnlyOne = charge.selectionType === 'only_one';
                const canIncrease =
                    charge.maxQuantity === null || quantity < charge.maxQuantity;
                // Mandatory addons and forced young driver charge can't be reduced below one
                const canDecrease = (!isMandatory && !isYoungDriverLocked) || quantity > 1;

                return (
                    <div
                        key={charge.id}
                        onClick={() => onToggleExtra(charge.id)}
                        className={`w-full rounded-[0.5rem] border p-[1rem] sm:p-[1.125rem] flex items-center justify-between gap-[1rem] cursor-pointer transition-all hover:border-[#761B6F]/60 ${isSelected
                                ? 'border-[#761B6F] bg-[#FAF7FA]'
                                : 'border-[#D9D9D9] bg-white'
                            }`}
                    >
                        {/* Checkbox and Text */}
                        <div className={`flex ${isPermitCharge ? 'items-start' : 'items-center'} gap-[0.875rem] sm:gap-[1rem] min-w-0 flex-1`}>
                            {/* Square Checkbox matching the design */}
                            <span
                                aria-hidden="true"
                                className={`flex h-[1.375rem] w-[1.375rem] shrink-0 items-center justify-center rounded-[0.25rem] border-2 transition-colors ${isPermitCharge ? 'mt-[0.125rem]' : ''} ${isSelected
                                        ? 'border-[#761B6F] bg-[#761B6F]'
                                        : 'border-black bg-white'
                                    }`}
                            >
                                {isSelected && (
                                    <Check size={14} strokeWidth={3} className="text-white" />
                                )}
                            </span>

                            {/* Label + Price */}
                            <div className="flex flex-col min-w-0">
                                <div className="flex items-center gap-[0.5rem] flex-wrap">
                                    <p className="text-[0.9375rem] sm:text-[1rem] font-bold text-black leading-snug">
                                        {charge.label}
                                    </p>
                                    {isPermitCharge && (
                                        <span className="rounded-full bg-[#761B6F]/10 px-[0.625rem] py-[0.1875rem] text-[0.75rem] font-semibold text-[#761B6F]">
                                            {t('reservation_page.recommended')}
                                        </span>
                                    )}
                                </div>
                                {isPermitCharge && (
                                    <p className="text-[0.8125rem] text-[#6B6B6B] mt-[0.25rem] leading-relaxed">
                                        {t('reservation_page.plans_and_extras.driving_permit_description')}
                                    </p>
                                )}
                                <p className="text-[0.8125rem] sm:text-[0.875rem] text-[#4A4A4A] mt-[0.25rem]">
                                    {formatCurrency(charge.basePrice.withoutTaxes.amount)}
                                    {isDaily && ` / ${t('reservation_page.day')}`}
                                </p>
                            </div>
                        </div>

                        {/* Right side: Included badge or Quantity Stepper */}
                        <div className="flex items-center gap-[0.75rem] shrink-0">
                            {isYoungDriverLocked && (
                                <span className="rounded-full bg-amber-100 px-[0.625rem] py-[0.25rem] text-[0.75rem] font-medium text-amber-700">
                                    Required
                                </span>
                            )}
                            {!isYoungDriverLocked && isMandatory && (
                                <span className="rounded-full bg-[#761B6F]/10 px-[0.625rem] py-[0.25rem] text-[0.75rem] font-medium text-[#761B6F]">
                                    {t('reservation_page.plans_and_extras.included')}
                                </span>
                            )}

                            {!isOnlyOne && isSelected && (
                                <div className="flex items-center overflow-hidden rounded-[0.3125rem] border border-[#D9D9D9] bg-white">
                                    <button
                                        type="button"
                                        aria-label={`Decrease ${charge.label} quantity`}
                                        disabled={!canDecrease}
                                        onClick={(event) => {
                                            event.stopPropagation();
                                            if (canDecrease) {
                                                onQuantityChange(charge.id, quantity - 1);
                                            }
                                        }}
                                        className={`flex h-[2.25rem] w-[2.25rem] items-center justify-center text-[#333] transition-colors ${canDecrease
                                                ? 'hover:bg-[#F4E8F3]'
                                                : 'cursor-not-allowed opacity-40'
                                            }`}
                                    >
                                        <Minus size={14} strokeWidth={2} />
                                    </button>

                                    <span className="flex h-[2.25rem] w-[2.5rem] items-center justify-center border-x border-[#D9D9D9] text-[0.875rem] font-medium">
                                        {quantity}
                                    </span>

                                    <button
                                        type="button"
                                        aria-label={`Increase ${charge.label} quantity`}
                                        disabled={!canIncrease}
                                        onClick={(event) => {
                                            event.stopPropagation();
                                            if (canIncrease) {
                                                onQuantityChange(charge.id, quantity + 1);
                                            }
                                        }}
                                        className={`flex h-[2.25rem] w-[2.25rem] items-center justify-center text-[#333] transition-colors ${canIncrease
                                                ? 'hover:bg-[#F4E8F3]'
                                                : 'cursor-not-allowed opacity-40'
                                            }`}
                                    >
                                        <Plus size={14} strokeWidth={2} />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
