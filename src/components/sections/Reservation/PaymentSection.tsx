'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Check } from 'lucide-react';

import Button from '@/components/common/Button';
import { formatPrice } from '@/lib/format-price';
import { useCurrency } from '@/context/CurrencyContext';

type PaymentSectionProps = {
  paymentType: 'full' | 'partial';
  totalPrice: number;
  submitting: boolean;
  error: string;
  onSelect: (type: 'full' | 'partial') => void;
  onContinue: () => void;
};

export default function PaymentSection({
  paymentType,
  totalPrice,
  submitting,
  error,
  onSelect,
  onContinue,
}: PaymentSectionProps) {
  const t = useTranslations('');
  const { formatCurrency, selectedCurrency } = useCurrency();

  const partialPrice = totalPrice * 0.5;

  const isFullOverLimit = totalPrice > 2000;
  const isPartialOverLimit = partialPrice > 2000;
  const isPartialPossible = !isPartialOverLimit;

  // If Full exceeds 2000 but Partial is possible, auto-select partial
  useEffect(() => {
    if (isFullOverLimit && isPartialPossible && paymentType === 'full') {
      onSelect('partial');
    }
  }, [isFullOverLimit, isPartialPossible, paymentType, onSelect]);

  const options = [
    {
      type: 'full' as const,
      title: t('reservation_page.how_you_pay.pay_in_full.title'),
      description: t('reservation_page.how_you_pay.pay_in_full.description'),
      amount: totalPrice,
      disabled: isFullOverLimit,
    },
    {
      type: 'partial' as const,
      title: t('reservation_page.how_you_pay.pay_partial.title'),
      description: t('reservation_page.how_you_pay.pay_partial.description'),
      amount: partialPrice,
      disabled: isPartialOverLimit,
    },
  ];

  return (
    <div className="flex w-full flex-col gap-[1.5625rem]">
      <h3>2. {t('reservation_page.how_you_pay.title')}</h3>

      <div className="flex flex-col gap-[0.9375rem]">
        {options.map((option) => {
          const isSelected = !option.disabled && paymentType === option.type;

          return (
            <div
              key={option.type}
              onClick={option.disabled ? undefined : () => onSelect(option.type)}
              className={`flex items-center justify-between gap-[1.25rem] rounded-[0.625rem] border p-[1.25rem] transition-all ${option.disabled
                ? 'border-[#D9D9D9] bg-gray-50/70 opacity-60 cursor-not-allowed'
                : isSelected
                  ? 'border-[#761B6F] ring-1 ring-[#761B6F] cursor-pointer'
                  : 'border-[#D9D9D9] hover:border-[#761B6F]/60 cursor-pointer'
                }`}
            >
              <div className="flex items-start gap-[0.625rem]">
                {/* Radio circle */}
                <span
                  aria-hidden="true"
                  className={`mt-[0.125rem] flex h-[1.125rem] w-[1.125rem] shrink-0 items-center justify-center rounded-full border ${isSelected
                    ? 'border-[#761B6F] bg-[#761B6F]'
                    : 'border-[#D9D9D9] bg-white'
                    }`}
                >
                  {isSelected && (
                    <Check size={12} strokeWidth={3} className="text-white" />
                  )}
                </span>

                <div className="flex flex-col">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="!font-medium">{option.title}</p>
                    {option.disabled && (
                      <span className="text-[0.75rem] font-semibold text-[#8B0000] bg-[#FFEEEE] px-2 py-0.5 rounded-full">
                        Exceeds 2000 USD
                      </span>
                    )}
                  </div>
                  {option.type === 'partial' ? (
                    <div className="flex flex-col gap-0.5">
                      <p className="!text-[0.85rem] text-[#6B6B6B]">
                        {t('reservation_page.how_you_pay.pay_partial.pay_now', {
                          amount: formatCurrency(partialPrice),
                        })}
                      </p>
                      <p className="!text-[0.85rem] text-[#6B6B6B]">
                        {t(
                          'reservation_page.how_you_pay.pay_partial.pay_at_pickup',
                          {
                            amount: formatCurrency(totalPrice - partialPrice),
                          }
                        )}
                      </p>
                    </div>
                  ) : (
                    <p className="!text-[0.85rem] text-[#6B6B6B]">
                      {option.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-end shrink-0">
                <p className="!font-medium">
                  {formatCurrency(option.amount)}
                </p>
                {selectedCurrency !== 'USD' && (
                  <span className="text-[0.75rem] text-[#6B6B6B]">
                    ≈ USD {formatPrice(option.amount)}
                  </span>
                )}
              </div>
            </div>
          );
        })}

        <p className="!text-[0.85rem] text-[#6B6B6B]">
          {t('reservation_page.how_you_pay.description')}
        </p>

        {/* Warning banner ONLY when neither partial nor full payment is possible */}
        {!isPartialPossible && (
          <div className="rounded-[0.625rem] border border-[#D9D9D9] p-4 text-[0.875rem] font-medium leading-relaxed">
            This booking exceeds the 2000 USD limit that supported by our payment gateway. Your booking is placed as &quot;Pending&quot; and one of our support agent will reach to you.
          </div>
        )}

        {['INR', 'RUB', 'CNY', 'AED'].includes(selectedCurrency) && (
          <p className="!text-[0.8125rem] text-[#761B6F] font-medium bg-[#F4E8F3] p-2.5 rounded-md">
            All transactions are processed in USD. The converted amounts in {selectedCurrency} are estimates based on live exchange rates.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-[0.625rem]">
        <div className="flex flex-col sm:flex-row gap-4 sm:gap-[1.5625rem] items-center justify-end">
          <div className="hidden sm:block w-full bg-[#D9D9D9] h-[1px]"></div>
          <Button
            variant="primary"
            type="button"
            disabled={submitting}
            onClick={onContinue}
            className={`w-full sm:w-auto shrink-0 ${submitting ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {submitting
              ? t('common.please_wait')
              : !isPartialPossible
                ? 'Place booking as pending'
                : t('reservation_page.cta_continue_to_payment')}
          </Button>
        </div>

        {error && (
          <p className="!text-[0.85rem] text-[#8B0000] text-right">{error}</p>
        )}
      </div>
    </div>
  );
}
