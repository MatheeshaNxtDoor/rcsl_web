'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Check } from 'lucide-react';

import { formatPrice } from '@/lib/format-price';
import type {
  ExtrasCharge,
  LocalizedText,
  RentalPackage,
} from './types';

type PlansSectionProps = {
  packages: RentalPackage[];
  additionalCharges: ExtrasCharge[];
  loading: boolean;
  error: string;
  selectedPackageId: number | null;
  securityDeposits: Record<string, number> | undefined;
  onSelectPackage: (packageId: number) => void;
};

export default function PlansSection({
  packages,
  additionalCharges,
  loading,
  error,
  selectedPackageId,
  securityDeposits,
  onSelectPackage,
}: PlansSectionProps) {
  const t = useTranslations('');
  const locale = useLocale() as keyof LocalizedText;

  if (loading) {
    return (
      <div className="relative h-[45.25rem] flex flex-col items-center justify-center gap-[0.625rem]">
        <div className="relative max-w-[40rem] flex flex-col items-center justify-center gap-[0.625rem]">
          <h2>{t('reservation_page.plans_loading.title')}</h2>
          <p className="text-center">
            {t('reservation_page.plans_loading.description')}
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="relative h-[45.25rem] flex flex-col items-center justify-center gap-[0.625rem]">
        <div className="relative max-w-[40rem] flex flex-col items-center justify-center gap-[0.625rem]">
          <h2>{t('reservation_page.plans_error.title')}</h2>
          <p className="text-center">
            {t('reservation_page.plans_error.description')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 relative w-full min-h-[100px] gap-[1.5625rem]">
      {packages.map((pkg) => {
        const isSelected = selectedPackageId === pkg.packageId;
        const charge = additionalCharges.find(
          (item) => item.id === pkg.packageId
        );
        const securityDeposit = securityDeposits?.[pkg.packageKey];

        return (
          <div
            key={pkg.id}
            onClick={() => onSelectPackage(pkg.packageId)}
            className={`w-full rounded-[0.625rem] border p-[1.5rem] flex flex-col gap-[1.25rem] cursor-pointer transition-all hover:border-[#761B6F]/60 ${
              isSelected
                ? 'border-[#761B6F] ring-1 ring-[#761B6F]'
                : 'border-[#D9D9D9]'
            }`}
          >
            {/* Plan name, with the tag pinned to the far right */}
            <div className="flex items-center justify-between gap-[0.625rem]">
              <p className="!text-[1.125rem] !font-semibold">
                {t(
                  `reservation_page.plans_and_extras.plan_names.${pkg.packageKey}`
                )}
              </p>

              {isSelected && (
                <span className="w-fit shrink-0 rounded-full bg-[#F4E8F3] px-[0.625rem] py-[0.1875rem] !text-[0.6875rem] !font-semibold uppercase tracking-[0.05em] text-[#761B6F]">
                  {t('reservation_page.plans_and_extras.selected')}
                </span>
              )}
            </div>

            {/* Total price: incl. taxes, then excl. taxes */}
            {charge && (
              <div className="flex flex-col gap-[0.1875rem]">
                <p className="!text-[1.5rem] !font-bold leading-tight">
                  <span className="uppercase">
                    {charge.totalPrice.withTaxes.currency}
                  </span>{' '}
                  {formatPrice(charge.totalPrice.withTaxes.amount)}
                </p>
                <p className="!text-[0.8125rem] text-[#6B6B6B]">
                  <span className="uppercase">
                    {charge.totalPrice.withoutTaxes.currency}
                  </span>{' '}
                  {formatPrice(charge.totalPrice.withoutTaxes.amount)} excl. taxes
                </p>
              </div>
            )}

            <div className="border-t border-[#EBEBEB]" />

            {/* Localized feature list with check icons */}
            <ul className="flex flex-col gap-[0.625rem]">
              {pkg.features.map((feature) => (
                <li
                  key={feature.id}
                  className="flex items-start gap-[0.625rem]"
                >
                  <Check
                    size={16}
                    strokeWidth={2.5}
                    className="mt-[0.1875rem] shrink-0 text-[#761B6F]"
                  />
                  <span className="text-[0.95rem] text-[#666]">
                    {feature.description[locale] ?? feature.description.en}
                  </span>
                </li>
              ))}
            </ul>

            {/* Security deposit as a quiet label/value row */}
            {securityDeposit !== undefined && (
              <div className="flex items-center justify-between gap-[0.625rem]">
                <p className="!text-[0.85rem] text-[#6B6B6B]">
                  {t('reservation_page.vehicles_card.security_deposit')}
                </p>
                <p className="!text-[0.95rem] !font-medium">
                  USD {formatPrice(securityDeposit, 0)}
                </p>
              </div>
            )}

            {/* Per-day base price, pinned to the card bottom */}
            {charge && (
              <div className="mt-auto flex flex-col gap-[0.1875rem] border-t border-[#EBEBEB] pt-[1.25rem]">
                <p className="!font-medium">
                  <span className="uppercase">
                    {charge.basePrice.withTaxes.currency}
                  </span>{' '}
                  {formatPrice(charge.basePrice.withTaxes.amount)} /{' '}
                  {t('reservation_page.day')}
                </p>
                <p className="!text-[0.8125rem] text-[#6B6B6B]">
                  <span className="uppercase">
                    {charge.basePrice.withoutTaxes.currency}
                  </span>{' '}
                  {formatPrice(charge.basePrice.withoutTaxes.amount)} /{' '}
                  {t('reservation_page.day')} excl. taxes
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
