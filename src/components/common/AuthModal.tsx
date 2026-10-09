'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';

import AuthFlow from '@/components/sections/login/Auth';

type AuthModalProps = {
  open: boolean;
  onClose: () => void;
  /** Called on successful sign-in/sign-up (modal closes, parent refreshes). */
  onSuccess: () => void;
  /** Where Google OAuth returns to (e.g. the current /reserve URL with cart). */
  returnTo: string;
};

export default function AuthModal({
  open,
  onClose,
  onSuccess,
  returnTo,
}: AuthModalProps) {
  // Close on Escape
  useEffect(() => {
    if (!open) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [open, onClose]);

  // Lock body scroll while open
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-[1.25rem]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[28rem] rounded-[0.625rem] bg-white p-[2.1875rem]"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-[1.25rem] top-[1.25rem] text-[#666] transition-colors hover:text-black"
        >
          <X size={20} strokeWidth={2} />
        </button>

        <AuthFlow onSuccess={onSuccess} returnTo={returnTo} />
      </div>
    </div>
  );
}
