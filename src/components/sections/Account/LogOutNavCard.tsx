'use client';

import { useTranslations, useLocale } from 'next-intl';
import { LogOut } from 'lucide-react';
import { authClient } from '@/lib/auth/client';
import { useState } from 'react';

export default function LogOutNavCard() {
  const t = useTranslations('');
  const locale = useLocale();
  const [loading, setLoading] = useState(false);

  const handleSignOut = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await authClient.signOut();
    } catch (e) {
      console.error('Sign out failed', e);
    } finally {
      window.location.href = `/${locale}/auth`;
    }
  };

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={loading}
      className="flex w-full items-start gap-[0.9375rem] rounded-[0.625rem] border border-[#D9D9D9] p-[1.25rem] text-left transition-colors hover:border-red-500/60 hover:bg-red-50/20 cursor-pointer disabled:opacity-60"
    >
      <LogOut size={28} strokeWidth={1.5} className="shrink-0 text-red-600" />
      <div className="flex flex-col gap-[0.3125rem]">
        <p className="!font-medium text-red-600">
          {t('account_page.logout_card.title')}
        </p>
        <p className="!text-[0.8125rem] text-[#6B6B6B]">
          {t('account_page.logout_card.description')}
        </p>
      </div>
    </button>
  );
}
