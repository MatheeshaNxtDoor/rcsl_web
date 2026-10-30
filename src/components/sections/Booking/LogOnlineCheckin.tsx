'use client';

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { FormEvent } from "react";
import Image from "next/image";
import Button from "@/components/common/Button";

export default function OnlineCheckInForm() {
    const router = useRouter();

    const t = useTranslations('');

    const [bookingNumber, setBookingNumber] = useState('');

    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setLoading(true);
        setError("");

        const cleanBookingNumber = bookingNumber.trim().toUpperCase();

        const response = await fetch(`/api/booking/get/${encodeURIComponent(cleanBookingNumber)}`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
            },
        });

        const data = await response.json();

        if (data.bookingId) {
            router.push(`/booking/online-check-in/${data.bookingId}`);
        } else {
            setLoading(false);
            setError(data.error);
        }
    }

    return (
        <div className="w-fit-content h-fit-content flex flex-col justify-center items-top relative">
            <div className="flex flex-col justify-center items-center relative pb-[0.625rem]">
                <Image
                    src="/images/common/logo-dark-rcsl.png"
                    alt="Rental Cars Sri Lanka Logo"
                    width={91}
                    height={63}
                    className="w-[6.6875rem] h-auto object-contain"
                />
            </div>
            {error && (
                <p className="text-center text-red-600 pb-[0.625rem]">{error}</p>
            )}
            <form onSubmit={handleSubmit} className="gap-[0.9375rem] relative flex flex-col items-center justify-center">
                <h3>{t('login_page.online_checkin.title')}</h3>
                <p>{t('login_page.online_checkin.description')}</p>
                <label className='block relative relative pt-[0.9375rem]'>
                    {/*<span className="mb-1 block text-[1rem]"> Email Address</span>*/}
                    <input type="text"
                        value={bookingNumber}
                        onChange={(event) => setBookingNumber(event.target.value.toUpperCase())}
                        required
                        autoComplete="bookingNumber"
                        placeholder={t('login_page.online_checkin.booking_number')}
                        className="w-[21.875rem] relative h-[2.625rem] p-[0.625rem] rounded-[0.3125rem] border border-[#D9D9D9] uppercase placeholder:normal-case"
                    />
                </label>
                <Button variant="primary" className="!w-full !max-w-[21.875rem] disabled:opacity-50 disabled:cursor-not-allowed" type="submit" disabled={loading}>{loading ? t('common.please_wait') : t('common.cta_continue')}</Button>
            </form>
        </div>
    )
}