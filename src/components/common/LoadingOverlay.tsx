'use client';

import { useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';

type LoadingOverlayProps = {
  show: boolean;
};

export default function LoadingOverlay({ show }: LoadingOverlayProps) {
  const t = useTranslations('');

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-white/60 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-[0.9375rem] rounded-[0.625rem] border border-[#D9D9D9] bg-white px-[3.125rem] py-[1.5625rem] shadow-[0_0.5rem_1.5rem_rgba(0,0,0,0.12)]">
        <Loader2 size={28} className="animate-spin text-[#761B6F]" />
        <p className="!text-[1.125rem] !font-medium">
          {t('common.please_wait')}
        </p>
      </div>
    </div>
  );
}
