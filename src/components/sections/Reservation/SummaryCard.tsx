'use client';

import { useTranslations } from 'next-intl';
import { Car, Gift, Receipt, ShieldCheck } from 'lucide-react';

import Button from '@/components/common/Button';
import { formatPrice } from '@/lib/format-price';
import { useCurrency } from '@/context/CurrencyContext';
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

export default function SummaryCard({
  vehicle,
  planPricing,
  taxes,
  totalPrice,
  rentalDays,
  extras,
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
  const { formatCurrency, selectedCurrency } = useCurrency();

  return (
    <div className="col-span-2">
      <div className="flex w-full flex-col gap-[1.25rem] rounded-[0.625rem] border border-[#D9D9D9] p-[1.25rem]">
        <h4>{t('reservation_page.summary')}</h4>

        {vehicle && (
          <div className="flex items-center">
            <img
              src={vehicle.imageUrl}
              alt={vehicle.name}
              className="w-[23.75rem] h-[11.875rem] object-contain"
            />
          </div>
        )}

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
                {limitedMileage && (
                  <p className="!text-[0.8125rem] font-medium text-[#761B6F]">
                    {t('reservation_page.vehicles_card.limited_mileage')}
                    {vehicle.dailyDistanceLimit > 0
                      ? ` (${vehicle.dailyDistanceLimit * rentalDays} KM)`
                      : ''}
                  </p>
                )}
              </div>
            </div>
            <p>{formatCurrency(vehicle.totalPriceWithoutTaxes)}</p>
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
            <p>{formatCurrency(planPricing.totalPrice.withoutTaxes.amount)}</p>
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
                <p>{formatCurrency(extra.amount)}</p>
              </div>
            ))}
          </div>
        )}

        {/* Coupon savings (discount is shown as savings, not a price cut) */}
        {appliedSavings && (
          <div className="flex items-center justify-between gap-[0.625rem]">
            <p className="!font-medium text-[#761B6F]">
              {t('reservation_page.you_save')}
              {appliedDiscountNames.length > 0 && (
                <span className="!font-normal text-[#6B6B6B]">
                  {' '}
                  · {appliedDiscountNames.join(', ')}
                </span>
              )}
            </p>
            <p className="!font-medium text-[#761B6F]">
              −{formatCurrency(appliedSavings.amount)}
            </p>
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
                <p>{formatCurrency(tax.amount)}</p>
              </div>
            ))}
          </div>
        )}

        {/* Discount code (review steps only) */}
        {onCouponCodeChange && onApplyCoupon && (
          <div className="flex flex-col gap-[0.625rem]">
            <p className="!text-[0.85rem] !font-medium text-[#6B6B6B]">
              {t('reservation_page.discount_code')}
            </p>

            {couponStatus === 'applied' ? (
              /* Applied: show the code with a remove option */
              <div className="flex items-center justify-between gap-[0.625rem] rounded-[0.3125rem] border border-[#761B6F] bg-[#F4E8F3] px-[0.75rem] py-[0.625rem]">
                <div className="flex flex-col">
                  <p className="!text-[0.8125rem] !font-medium text-[#761B6F]">
                    {t('reservation_page.coupon_applied')}
                  </p>
                  <p className="!text-[0.95rem] !font-semibold">
                    {couponCode}
                    {appliedDiscountNames.length > 0 && (
                      <span className="!font-normal text-[#6B6B6B]">
                        {' '}
                        · {appliedDiscountNames.join(', ')}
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
              /* Idle / validating: input + apply button */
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
                    className={
                      couponStatus === 'validating'
                        ? 'opacity-50 cursor-not-allowed'
                        : ''
                    }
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

        <div className="flex items-center justify-between gap-[0.625rem]">
          <p className="!font-semibold">{t('reservation_page.total')}</p>
          <div className="flex flex-col items-end">
            <p className="!font-semibold">{formatCurrency(totalPrice)}</p>
            {selectedCurrency !== 'USD' && (
              <span className="text-[0.75rem] text-[#6B6B6B]">
                ≈ USD {formatPrice(totalPrice)}
              </span>
            )}
          </div>
        </div>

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
  );
}
