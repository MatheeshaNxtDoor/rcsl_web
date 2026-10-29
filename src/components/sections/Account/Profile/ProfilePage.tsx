'use client';

import { useTranslations } from "next-intl";
import ProfileNavCard from "../ProfileNavCard";
import SecurityNavCard from "../SecurityNavCard";
import BookingsNavCard from "../BookingsNavCard";
import LogOutNavCard from "../LogOutNavCard";
import { useEffect, useState } from "react";
import LoadingOverlay from '@/components/common/LoadingOverlay';
import WelcomeCard from "../WelcomeCard";
import type { Profile, BillingAddress } from "@/components/sections/Account/Profile/types"
import BillingAddressForm from './BillingAddress';

function ReadOnlyField({
    label,
    value,
    type = 'text',
}: {
    label: string;
    value?: string;
    type?: string;
}) {
    return (
        <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-700">
                {label}
            </label>

            <input
                type={type}
                value={value ?? ''}
                readOnly
                aria-readonly="true"
                className="
                    w-full rounded-lg border border-gray-200
                    bg-gray-100 px-4 py-3 text-gray-600
                    cursor-not-allowed
                "
            />
        </div>
    );
}


export default function ProfilePage() {
    const t = useTranslations('');

    const [profile, setProfile] = useState<Profile | null>(null);
    const [userEmail, setUserEmail] = useState('');
    const [error, setError] = useState(false);

    const [billingAddress, setBillingAddress] = useState<BillingAddress | null>(
        null
    );

    const [isLoading, setIsLoading] = useState(true);



    useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                const [meResponse] = await Promise.all([
                    fetch('/api/auth/me')
                ]);

                const meData = await meResponse.json();

                if (cancelled) return;

                if (!meResponse.ok) {
                    setError(true);
                    return;
                }

                setProfile(meData.profile ?? null);
                setUserEmail(meData.user?.email ?? '');
                setBillingAddress(meData.billingAddress ?? null);
            } catch {
                if (!cancelled) setError(true);
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        }

        load();

        return () => {
            cancelled = true;
        };
    }, []);


    return (
        <div className="section relative">
            <LoadingOverlay show={isLoading} />
            <div className="content-wrapper relative z-10 flex flex-col gap-[1.5625rem] py-[2rem] sm:py-[3.125rem] lg:flex-row">
                {/* Sidebar */}
                <aside className="hidden md:flex w-full shrink-0 flex-col gap-[1.5625rem] lg:w-[18.75rem]">
                    <WelcomeCard profile={profile} userEmail={userEmail}/>
                    <div className="hidden lg:flex lg:flex-col gap-[1.5625rem]">
                        <BookingsNavCard/>
                        <ProfileNavCard/>
                        <SecurityNavCard/>
                        <LogOutNavCard/>
                    </div>
                </aside>


            <div className="relative flex flex-col gap-[1.5625rem] w-full min-w-0">
                <section className="rounded-[0.625rem] p-4 sm:p-[1.5625rem] w-full border border-[#D9D9D9]">
                    <h3 className="mb-6 text-xl font-semibold">
                        {t('account_page.profile_section.profile_info')}
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                        <ReadOnlyField
                            label="First name"
                            value={profile?.firstName}
                        />

                        <ReadOnlyField
                            label="Last name"
                            value={profile?.lastName}
                        />

                        <ReadOnlyField
                            label="Phone"
                            value={profile?.phone}
                        />

                        <ReadOnlyField
                            label="Email"
                            value={userEmail}
                            type="email"
                        />

                        <ReadOnlyField
                            label="Birthdate"
                            value={profile?.dateOfBirth}
                            type="date"
                        />
                    </div>

                    <p className="mt-5 text-gray-500 max-w-[30.625rem]">
                        {t('account_page.profile_section.profile_disclaimer')}
                    </p>


                </section>
                <BillingAddressForm address={billingAddress} />


                {/*  */}

                </div>
            </div>
        </div>
    )

}