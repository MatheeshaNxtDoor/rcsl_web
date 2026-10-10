'use client';

import { useTranslations } from 'next-intl';
import { Check } from 'lucide-react';

import Button from '@/components/common/Button';
import { formatPrice } from '@/lib/format-price';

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

  const partialPrice = totalPrice * 0.5;

  const options = [
    {
      type: 'full' as const,
      title: t('reservation_page.how_you_pay.pay_in_full.title'),
      description: t('reservation_page.how_you_pay.pay_in_full.description'),
      amount: totalPrice,
    },
    {
      type: 'partial' as const,
      title: t('reservation_page.how_you_pay.pay_partial.title'),
      description: t('reservation_page.how_you_pay.pay_partial.description'),
      amount: partialPrice,
    },
  ];

  return (
    <div className="flex w-full flex-col gap-[1.5625rem]">
      <h3>2. {t('reservation_page.how_you_pay.title')}</h3>

      <div className="flex flex-col gap-[0.9375rem]">
        {options.map((option) => {
          const isSelected = paymentType === option.type;

          return (
            <div
              key={option.type}
              onClick={() => onSelect(option.type)}
              className={`flex items-center justify-between gap-[1.25rem] rounded-[0.625rem] border p-[1.25rem] cursor-pointer transition-all ${
                isSelected
                  ? 'border-[#761B6F] ring-1 ring-[#761B6F]'
                  : 'border-[#D9D9D9] hover:border-[#761B6F]/60'
              }`}
            >
              <div className="flex items-start gap-[0.625rem]">
                {/* Radio circle */}
                <span
                  aria-hidden="true"
                  className={`mt-[0.125rem] flex h-[1.125rem] w-[1.125rem] shrink-0 items-center justify-center rounded-full border ${
                    isSelected
                      ? 'border-[#761B6F] bg-[#761B6F]'
                      : 'border-[#D9D9D9] bg-white'
                  }`}
                >
                  {isSelected && (
                    <Check size={12} strokeWidth={3} className="text-white" />
                  )}
                </span>

                <div className="flex flex-col">
                  <p className="!font-medium">{option.title}</p>
                  <p className="!text-[0.85rem] text-[#6B6B6B]">
                    {option.description}
                  </p>
                </div>
              </div>

              <p className="!font-medium shrink-0">
                USD {formatPrice(option.amount)}
              </p>
            </div>
          );
        })}

        <p className="!text-[0.85rem] text-[#6B6B6B]">
          {t('reservation_page.how_you_pay.description')}
        </p>
      </div>

      <div className="flex flex-col gap-[0.625rem]">
        <div className="flex flex-row gap-[1.5625rem] items-center">
          <div className="w-full bg-[#D9D9D9] h-[1px]"></div>
          <Button
            variant="primary"
            type="button"
            disabled={submitting}
            onClick={onContinue}
            className={submitting ? 'opacity-50 cursor-not-allowed' : ''}
          >
            {submitting
              ? t('common.please_wait')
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
