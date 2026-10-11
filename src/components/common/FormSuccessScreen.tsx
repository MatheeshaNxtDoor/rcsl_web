'use client';

import { Check } from 'lucide-react';
import Button from '@/components/common/Button';

type FormSuccessScreenProps = {
  title: string;
  description: string;
  buttonText: string;
  onReset: () => void;
};

export default function FormSuccessScreen({
  title,
  description,
  buttonText,
  onReset,
}: FormSuccessScreenProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-[1.25rem] py-[2.5rem]">
      <div className="flex h-[4.375rem] w-[4.375rem] items-center justify-center rounded-full bg-[#761B6F]">
        <Check size={36} strokeWidth={3} className="text-white" />
      </div>

      <h3 className="text-center">{title}</h3>

      <p className="max-w-[26rem] text-center text-[#666]">{description}</p>

      <Button variant="secondary" type="button" onClick={onReset}>
        {buttonText}
      </Button>
    </div>
  );
}
