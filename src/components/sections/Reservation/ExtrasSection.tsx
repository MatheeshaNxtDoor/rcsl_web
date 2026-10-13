'use client';

import { useTranslations } from 'next-intl';
import { Check, Minus, Plus } from 'lucide-react';

import { formatPrice } from '@/lib/format-price';
import type { ExtrasCharge } from './types';

type ExtrasSectionProps = {
  addons: ExtrasCharge[];
  selectedExtras: Record<number, number>;
  onToggleExtra: (chargeId: number) => void;
  onQuantityChange: (chargeId: number, quantity: number) => void;
};

export default function ExtrasSection({
  addons,
  selectedExtras,
  onToggleExtra,
  onQuantityChange,
}: ExtrasSectionProps) {
  const t = useTranslations('');

  if (addons.length === 0) return null;

  return (
    <div className="grid grid-cols-3 relative w-full gap-[1.5625rem]">
      {addons.map((charge) => {
        const quantity = selectedExtras[charge.id] ?? 0;
        const isSelected = quantity > 0;
        const isDaily = charge.chargeType === 'daily';
        const isMandatory = charge.mandatory;
        // "Only one" charges have no quantity stepper
        const isOnlyOne = charge.selectionType === 'only_one';
        const canIncrease =
          charge.maxQuantity === null || quantity < charge.maxQuantity;
        // Mandatory addons can't be reduced below one
        const canDecrease = !isMandatory || quantity > 1;
        const hasTax =
          charge.basePrice.withTaxes.amount !==
          charge.basePrice.withoutTaxes.amount;

        return (
          <div
            key={charge.id}
            onClick={() => onToggleExtra(charge.id)}
            className={`w-full rounded-[0.625rem] border p-[1.25rem] flex flex-col gap-[1.25rem] cursor-pointer transition-all hover:border-[#761B6F]/60 ${
              isSelected
                ? 'border-[#761B6F] bg-[#FAF7FA]'
                : 'border-[#D9D9D9]'
            }`}
          >
            {/* Selection circle (+ "Included" badge on mandatory addons) */}
            <div className="flex items-center justify-between">
              <span
                aria-hidden="true"
                className={`flex h-[1.375rem] w-[1.375rem] items-center justify-center rounded-full border transition-colors ${
                  isSelected
                    ? 'border-[#761B6F] bg-[#761B6F]'
                    : 'border-[#D9D9D9] bg-white'
                }`}
              >
                {isSelected && (
                  <Check size={14} strokeWidth={3} className="text-white" />
                )}
              </span>

              {isMandatory && (
                <span className="rounded-full bg-[#761B6F]/10 px-[0.625rem] py-[0.25rem] !text-[0.75rem] !font-medium text-[#761B6F]">
                  {t('reservation_page.plans_and_extras.included')}
                </span>
              )}
            </div>

            {/* Name + price (+ excl. taxes line when HQ taxes the addon) */}
            <div className="flex flex-col gap-[0.3125rem]">
              <p className="!font-medium">{charge.label}</p>
              <p className="!text-[0.95rem] text-[#6B6B6B]">
                <span className="uppercase">
                  {charge.basePrice.withTaxes.currency}
                </span>{' '}
                {formatPrice(charge.basePrice.withTaxes.amount)}
                {isDaily && ` / ${t('reservation_page.day')}`}
              </p>

              {hasTax && (
                <p className="!text-[0.8125rem] text-[#6B6B6B]">
                  <span className="uppercase">
                    {charge.basePrice.withoutTaxes.currency}
                  </span>{' '}
                  {formatPrice(charge.basePrice.withoutTaxes.amount)}
                  {isDaily && ` / ${t('reservation_page.day')}`} excl. taxes
                </p>
              )}
            </div>

            {/* Quantity stepper — hidden when only one can be selected */}
            {!isOnlyOne && (
              <div className="flex w-fit items-center overflow-hidden rounded-[0.3125rem] border border-[#D9D9D9] bg-white">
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
                  className={`flex h-[2.75rem] w-[2.75rem] items-center justify-center text-[#333] transition-colors ${
                    canDecrease
                      ? 'hover:bg-[#F4E8F3]'
                      : 'cursor-not-allowed opacity-40'
                  }`}
                >
                  <Minus size={16} strokeWidth={2} />
                </button>

                <span className="flex h-[2.75rem] w-[3.5rem] items-center justify-center border-x border-[#D9D9D9] !font-medium">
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
                  className={`flex h-[2.75rem] w-[2.75rem] items-center justify-center text-[#333] transition-colors ${
                    canIncrease
                      ? 'hover:bg-[#F4E8F3]'
                      : 'cursor-not-allowed opacity-40'
                  }`}
                >
                  <Plus size={16} strokeWidth={2} />
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
