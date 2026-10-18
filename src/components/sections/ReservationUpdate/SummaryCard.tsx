'use client';

import { useTranslations } from 'next-intl';
import { Car, Gift, Receipt, ShieldCheck } from 'lucide-react';

import Button from '@/components/common/Button';
import { formatPrice } from '@/lib/format-price';
import type {
  SelectedPlanPricing,
  SummaryExtraRow,
  SummaryTaxRow,
  Vehicle,
} from './types';

type SummaryCardProps = {
  vehicle: Vehicle | null;
  planPricing: SelectedPlanPricing | null;
  taxes: SummaryTaxRow[];
  totalPrice: number;
  rentalDays: number;
  extras: SummaryExtraRow[];
  /** Submits the modification to HQ. When omitted, no CTA is rendered. */
  onContinue?: () => void;
  /** Locks the CTA while the modification request is in flight. */
  submitting?: boolean;
  /** Error message shown above the CTA. */
  error?: string;
};

export default function SummaryCard({
  vehicle,
  planPricing,
  taxes,
  totalPrice,
  rentalDays,
  extras,
  onContinue,
  submitting = false,
  error,
}: SummaryCardProps) {
  const t = useTranslations('');

  return (
    <div className="col-span-2">
      <div className="flex w-full flex-col gap-[1.25rem] rounded-[0.625rem] border border-[#D9D9D9] p-[1.25rem]">
        <h4>{t('reservation_page.summary')}</h4>

        {/* Vehicle row (excl. taxes — taxes are itemized below) */}
        {vehicle && (
          <div className="flex items-center justify-between gap-[0.625rem]">
            <div className="flex gap-[0.625rem]">
              <Car
                size={20}
                strokeWidth={1.5}
                className="shrink-0 text-[#761B6F]"
              />
              <div className="flex flex-col">
                <p>{vehicle.name}</p>
                {rentalDays > 0 && (
                  <p className="!text-[0.8125rem] text-[#6B6B6B]">
                    {t('reservation_page.rental_days', { count: rentalDays })}
                  </p>
                )}
              </div>
            </div>
            <p>USD {formatPrice(vehicle.totalPriceWithoutTaxes)}</p>
          </div>
        )}

        {/* Selected plan row (excl. taxes) */}
        {planPricing?.packageKey && (
          <div className="flex items-center justify-between gap-[0.625rem]">
            <div className="flex items-center gap-[0.625rem]">
              <ShieldCheck
                size={20}
                strokeWidth={1.5}
                className="shrink-0 text-[#761B6F]"
              />
              <p>
                {t(
                  `reservation_page.plans_and_extras.plan_names.${planPricing.packageKey}`
                )}
              </p>
            </div>
            <p>
              <span className="uppercase">
                {planPricing.totalPrice.withoutTaxes.currency}
              </span>{' '}
              {formatPrice(planPricing.totalPrice.withoutTaxes.amount)}
            </p>
          </div>
        )}

        {/* Selected extras */}
        {extras.length > 0 && (
          <div className="flex flex-col gap-[0.625rem]">
            <div className="flex items-center gap-[0.625rem]">
              <Gift
                size={20}
                strokeWidth={1.5}
                className="shrink-0 text-[#761B6F]"
              />
              <p>{t('reservation_page.plans_and_extras.extras')}</p>
            </div>

            {extras.map((extra) => (
              <div
                key={extra.id}
                className="flex items-center justify-between gap-[0.625rem] pl-[1.875rem]"
              >
                <p className="text-[#6B6B6B]">
                  {extra.quantity}x {extra.label}
                </p>
                <p>
                  <span className="uppercase">{extra.currency}</span>{' '}
                  {formatPrice(extra.amount)}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Applicable taxes, named by the API */}
        {taxes.length > 0 && (
          <div className="flex flex-col gap-[0.625rem]">
            <div className="flex items-center gap-[0.625rem]">
              <Receipt
                size={20}
                strokeWidth={1.5}
                className="shrink-0 text-[#761B6F]"
              />
              <p>{t('reservation_page.applicable_taxes')}</p>
            </div>

            {taxes.map((tax) => (
              <div
                key={tax.name}
                className="flex items-center justify-between gap-[0.625rem] pl-[1.875rem]"
              >
                <p className="text-[#6B6B6B]">{tax.name}</p>
                <p>
                  <span className="uppercase">{tax.currency}</span>{' '}
                  {formatPrice(tax.amount)}
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="border-t border-[#D9D9D9]" />

        {/* Grand total: vehicle + plan + extras + taxes */}
        <div className="flex items-center justify-between gap-[0.625rem]">
          <p className="!font-semibold">{t('reservation_page.total')}</p>
          <p className="!font-semibold">USD {formatPrice(totalPrice)}</p>
        </div>

        {error && (
          <p className="!text-[0.8125rem] text-[#8B0000]">{error}</p>
        )}

        {onContinue && (
          <Button
            variant="primary"
            type="button"
            className="w-full disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={onContinue}
            disabled={submitting}
          >
            {submitting
              ? t('common.please_wait')
              : t('reservation_update.modify_booking')}
          </Button>
        )}
      </div>
    </div>
  );
}
