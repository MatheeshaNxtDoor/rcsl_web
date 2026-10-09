'use client';

import { useTranslations } from 'next-intl';
import { AlarmClock, Check, CreditCard, IdCard } from 'lucide-react';

import { formatPrice } from '@/lib/format-price';

type ImportantInfoProps = {
  /** Raw pick-up time from the URL ("14:01:00"), rendered as "2:01 PM". */
  pickUpTime: string;
  /** Security deposit of the selected plan; section hides when null. */
  securityDeposit: number | null;
};

// "14:01:00" -> "2:01 PM"
function formatTime12h(time: string) {
  const hours = Number(time.split(':')[0]);
  const minutes = Number(time.split(':')[1]);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) return time;

  const period = hours >= 12 ? 'PM' : 'AM';
  const hours12 = hours % 12 || 12;

  return `${hours12}:${String(minutes).padStart(2, '0')} ${period}`;
}

export default function ImportantInfo({
  pickUpTime,
  securityDeposit,
}: ImportantInfoProps) {
  const t = useTranslations('');

  const bringItems = [
    t('reservation_page.important_info.bring_items.id_or_passport'),
    t('reservation_page.important_info.bring_items.idp'),
    t('reservation_page.important_info.bring_items.all_drivers_licenses'),
    t('reservation_page.important_info.bring_items.security_card'),
  ];

  return (
    <div className="flex w-full flex-col gap-[1.25rem] rounded-[0.625rem] border border-[#D9D9D9] p-[1.25rem]">
      {/* Arrive on Time */}
      <div className="flex flex-col gap-[0.625rem]">
        <div className="flex items-center gap-[0.625rem]">
          <AlarmClock
            size={22}
            strokeWidth={1.5}
            className="shrink-0 text-[#761B6F]"
          />
          <p className="!font-semibold">
            {t('reservation_page.important_info.arrive_on_time.title')}
          </p>
        </div>

        <p>{t('reservation_page.important_info.arrive_on_time.description')}</p>

        <p>
          {t.rich('reservation_page.important_info.arrive_on_time.pickup_time', {
            time: formatTime12h(pickUpTime),
            bold: (chunks) => <strong>{chunks}</strong>,
          })}
        </p>
      </div>

      <div className="border-t border-[#D9D9D9]" />

      {/* What to bring with you */}
      <div className="flex flex-col gap-[0.625rem]">
        <div className="flex items-center gap-[0.625rem]">
          <IdCard
            size={22}
            strokeWidth={1.5}
            className="shrink-0 text-[#761B6F]"
          />
          <p className="!font-semibold">
            {t('reservation_page.important_info.bring_items.title')}
          </p>
        </div>

        <p>{t('reservation_page.important_info.bring_items.description')}</p>

        <ul className="flex flex-col gap-[0.625rem]">
          {bringItems.map((item) => (
            <li key={item} className="flex items-start gap-[0.625rem]">
              <Check
                size={18}
                strokeWidth={2.5}
                className="mt-[0.125rem] shrink-0 text-[#761B6F]"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Refundable Deposit — only when the selected plan has one */}
      {securityDeposit !== null && (
        <>
          <div className="border-t border-[#D9D9D9]" />

          <div className="flex flex-col gap-[0.625rem]">
            <div className="flex items-center gap-[0.625rem]">
              <CreditCard
                size={22}
                strokeWidth={1.5}
                className="shrink-0 text-[#761B6F]"
              />
              <p className="!font-semibold">
                {t('reservation_page.important_info.security_deposit.title')}
              </p>
            </div>

            <p>
              {t.rich(
                'reservation_page.important_info.security_deposit.description',
                {
                  amount: `USD ${formatPrice(securityDeposit, 0)}`,
                  bold: (chunks) => <strong>{chunks}</strong>,
                }
              )}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
