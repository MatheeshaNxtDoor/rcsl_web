'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { AlarmClock, Check, CreditCard, IdCard } from 'lucide-react';

import { formatPrice } from '@/lib/format-price';
import { useCurrency } from '@/context/CurrencyContext';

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

type TabKey = 'arrive' | 'bring' | 'deposit';

export default function ImportantInfo({
  pickUpTime,
  securityDeposit,
}: ImportantInfoProps) {
  const t = useTranslations('');
  const { formatCurrency } = useCurrency();
  const [activeTab, setActiveTab] = useState<TabKey>('arrive');

  const bringItems = [
    t('reservation_page.important_info.bring_items.id_or_passport'),
    t('reservation_page.important_info.bring_items.idp'),
    t('reservation_page.important_info.bring_items.all_drivers_licenses'),
    t('reservation_page.important_info.bring_items.security_card'),
  ];

  return (
    <div className="w-full rounded-[0.625rem] border border-[#D9D9D9] bg-white overflow-hidden">
      {/* Tab Navigation */}
      <div className="flex border-b border-[#D9D9D9] overflow-x-auto min-w-0">
        <button
          type="button"
          onClick={() => setActiveTab('arrive')}
          className={`flex-1 flex items-center justify-center gap-[0.5rem] sm:gap-[0.625rem] py-[0.75rem] sm:py-[0.875rem] px-[0.75rem] sm:px-[1rem] border-b-2 font-medium text-[0.8125rem] sm:text-[0.95rem] whitespace-nowrap transition-colors ${activeTab === 'arrive'
              ? 'border-[#761B6F] text-[#761B6F]'
              : 'border-transparent text-[#666] hover:text-[#333]'
            }`}
        >
          <AlarmClock size={18} strokeWidth={1.5} className="shrink-0" />
          <span>{t('reservation_page.important_info.arrive_on_time.title')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('bring')}
          className={`flex-1 flex items-center justify-center gap-[0.5rem] sm:gap-[0.625rem] py-[0.75rem] sm:py-[0.875rem] px-[0.75rem] sm:px-[1rem] border-b-2 font-medium text-[0.8125rem] sm:text-[0.95rem] whitespace-nowrap transition-colors ${activeTab === 'bring'
              ? 'border-[#761B6F] text-[#761B6F]'
              : 'border-transparent text-[#666] hover:text-[#333]'
            }`}
        >
          <IdCard size={18} strokeWidth={1.5} className="shrink-0" />
          <span>{t('reservation_page.important_info.bring_items.title')}</span>
        </button>

        {securityDeposit !== null && (
          <button
            type="button"
            onClick={() => setActiveTab('deposit')}
            className={`flex-1 flex items-center justify-center gap-[0.5rem] sm:gap-[0.625rem] py-[0.75rem] sm:py-[0.875rem] px-[0.75rem] sm:px-[1rem] border-b-2 font-medium text-[0.8125rem] sm:text-[0.95rem] whitespace-nowrap transition-colors ${activeTab === 'deposit'
                ? 'border-[#761B6F] text-[#761B6F]'
                : 'border-transparent text-[#666] hover:text-[#333]'
              }`}
          >
            <CreditCard size={18} strokeWidth={1.5} className="shrink-0" />
            <span>
              {t('reservation_page.important_info.security_deposit.title')}
            </span>
          </button>
        )}
      </div>

      {/* Tab Content */}
      <div className="p-[1.25rem] min-h-[7.5rem] flex flex-col justify-center gap-[0.625rem]">
        {activeTab === 'arrive' && (
          <div className="flex flex-col gap-[0.625rem]">
            <p>{t('reservation_page.important_info.arrive_on_time.description')}</p>
            <p>
              {t.rich(
                'reservation_page.important_info.arrive_on_time.pickup_time',
                {
                  time: formatTime12h(pickUpTime),
                  bold: (chunks) => <strong>{chunks}</strong>,
                }
              )}
            </p>
          </div>
        )}

        {activeTab === 'bring' && (
          <div className="flex flex-col gap-[0.625rem]">
            <p>{t('reservation_page.important_info.bring_items.description')}</p>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-[0.5rem]">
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
        )}

        {activeTab === 'deposit' && securityDeposit !== null && (
          <div className="flex flex-col gap-[0.625rem]">
            <p>
              {t.rich(
                'reservation_page.important_info.security_deposit.description',
                {
                  amount: formatCurrency(securityDeposit, 0),
                  bold: (chunks) => <strong>{chunks}</strong>,
                }
              )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
