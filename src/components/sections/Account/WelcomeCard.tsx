import Link from 'next/link';
import { useTranslations } from 'next-intl';

import Button from '@/components/common/Button';
import type { Profile } from './types';

type WelcomeCardProps = {
  profile: Profile | null;
  userEmail: string;
};

export default function WelcomeCard({ profile, userEmail }: WelcomeCardProps) {
  const t = useTranslations('');

  return (
    <div className="flex flex-col gap-[0.9375rem] rounded-[0.625rem] border border-[#D9D9D9] p-[1.5625rem]">
      <div>
        <h4>{t('account_page.welcome_back')}</h4>
        <h4>{profile?.firstName ?? userEmail}</h4>
      </div>

      {profile?.hq_id && (
        <p className="!text-[0.85rem] text-[#6B6B6B]">
          {t('account_page.driver_id', { id: profile.hq_id })}
        </p>
      )}

      <Link href="/reserve" className="w-full">
        <Button variant="primary" type="button" className="w-full">
          {t('account_page.book_a_new_car')}
        </Button>
      </Link>
    </div>
  );
}
