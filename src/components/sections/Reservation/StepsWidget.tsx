import { useTranslations } from 'next-intl';

import { formatPrice } from '@/lib/format-price';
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
      <p className="!font-medium !text-white">{number}</p>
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

  // A card is clickable only when it points to a PREVIOUS step
  const isNavigable = (cardNumber: number) => cardNumber < activeCard;

  const cardClassName = (cardNumber: number) =>
    `rounded-[0.625rem] border flex flex-col justify-center md:justify-between gap-2 md:gap-[1.25rem] p-[0.625rem] transition-colors shrink-0 min-[654px]:shrink min-[654px]:flex-1 min-[654px]:min-w-fit md:min-w-0 md:flex-initial md:shrink ${
      isNavigable(cardNumber)
        ? 'cursor-pointer border-[#D9D9D9] hover:border-[#761B6F]/60'
        : 'border-[#D9D9D9]'
    }`;

  return (
    <div className="w-full min-w-0 flex md:grid md:grid-cols-12 gap-3 md:gap-[1.5652rem] overflow-x-auto md:overflow-visible md:min-h-[9.375rem] pb-2 md:pb-0">
      {/* 1 — Rental Location And Dates (always known from the URL) */}
      <div
        onClick={() => isNavigable(1) && onNavigate(CARD_STEPS[1])}
        className={`md:col-span-4 ${cardClassName(1)}`}
      >
        <div className="flex items-center justify-center md:justify-start gap-[0.625rem] whitespace-nowrap">
          <StepBadge number={1} isActive={activeCard === 1} />
          <p className="!font-medium">
            {t('reservation_page.reservation_widget.rental_location_and_dates.title')}
          </p>
        </div>

        <div className="hidden md:flex gap-[1.25rem]">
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
        className={`md:col-span-3 ${cardClassName(2)}`}
      >
        <div className="flex items-center justify-center md:justify-start gap-[0.625rem] whitespace-nowrap">
          <StepBadge number={2} isActive={activeCard === 2} />
          <p className="!font-medium">
            {t('reservation_page.reservation_widget.vehicle.title')}
          </p>
        </div>

        {vehicleName ? (
          <div className="hidden md:flex flex-col">
            <p className="!font-medium">{vehicleName}</p>
            {vehicleTotalPrice !== null && (
              <p className="!text-[0.95rem] text-[#6B6B6B]">
                {formatCurrency(vehicleTotalPrice)}
              </p>
            )}
          </div>
        ) : (
          <div className="hidden md:block">
            <p>{t('reservation_page.reservation_widget.vehicle.description')}</p>
          </div>
        )}
      </div>

      {/* 3 — Plan and Extras */}
      <div
        onClick={() => isNavigable(3) && onNavigate(CARD_STEPS[3])}
        className={`md:col-span-3 ${cardClassName(3)}`}
      >
        <div className="flex items-center justify-center md:justify-start gap-[0.625rem] whitespace-nowrap">
          <StepBadge number={3} isActive={activeCard === 3} />
          <p className="!font-medium">
            {t('reservation_page.reservation_widget.insuarance_and_extras.title')}
          </p>
        </div>

        {selectedPackageKey ? (
          <div className="hidden md:flex gap-[1.25rem]">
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
          <div className="hidden md:block">
            <p>
              {t(
                'reservation_page.reservation_widget.insuarance_and_extras.description'
              )}
            </p>
          </div>
        )}
      </div>

      {/* 4 — Review */}
      <div className={`md:col-span-2 ${cardClassName(4)}`}>
        <div className="flex items-center justify-center md:justify-start gap-[0.625rem] whitespace-nowrap">
          <StepBadge number={4} isActive={activeCard === 4} />
          <p className="!font-medium">
            {t('reservation_page.reservation_widget.review')}
          </p>
        </div>

        {vehicleName && (
          <div className="hidden md:flex flex-col">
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
  );
}
