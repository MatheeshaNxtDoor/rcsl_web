import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Settings } from 'lucide-react';

export default function SecurityNavCard() {
  const t = useTranslations('');

  return (
    <Link
      href="/account/settings"
      className="flex items-start gap-[0.9375rem] rounded-[0.625rem] border border-[#D9D9D9] p-[1.25rem] transition-colors hover:border-[#761B6F]/60"
    >
      <Settings size={28} strokeWidth={1.5} className="shrink-0" />
      <div className="flex flex-col gap-[0.3125rem]">
        <p className="!font-medium">
          {t('account_page.security_card.title')}
        </p>
        <p className="!text-[0.8125rem] text-[#6B6B6B]">
          {t('account_page.security_card.description')}
        </p>
      </div>
    </Link>
  );
}
