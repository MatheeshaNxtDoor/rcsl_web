'use client';

import { useEffect, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { KeyRound, Mail } from "lucide-react";

import Button from "@/components/common/Button";
import LoadingOverlay from "@/components/common/LoadingOverlay";
import { authClient } from "@/lib/auth/client";
import WelcomeCard from "../WelcomeCard";
import ProfileNavCard from "../ProfileNavCard";
import SecurityNavCard from "../SecurityNavCard";
import BookingsNavCard from "../BookingsNavCard";
import LogOutNavCard from "../LogOutNavCard";
import type { Profile } from "@/components/sections/Account/types";

type LinkedAccount = {
    id: string;
    providerId: string;
    accountId: string;
};

const INPUT_CLASS =
    "w-full h-[2.625rem] p-[0.625rem] rounded-[0.3125rem] border border-[#D9D9D9] bg-white text-[#333] outline-none focus:border-[#761B6F]";

function StatusBadge({ connected, label }: { connected: boolean; label: string }) {
    return (
        <span
            className={`w-fit shrink-0 rounded-[0.3125rem] px-[0.625rem] py-[0.1875rem] !text-[0.8125rem] !font-medium ${
                connected
                    ? 'bg-green-100 text-green-800'
                    : 'bg-[#EBEBEB] text-[#6B6B6B]'
            }`}
        >
            {label}
        </span>
    );
}

export default function SettingsPage() {
    const t = useTranslations('');

    const [profile, setProfile] = useState<Profile | null>(null);
    const [userEmail, setUserEmail] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    /* --------------------------- Change password --------------------------- */

    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [passwordSubmitting, setPasswordSubmitting] = useState(false);
    const [passwordError, setPasswordError] = useState('');
    const [passwordSuccess, setPasswordSuccess] = useState('');

    /* --------------------------- Linked accounts -------------------------- */

    const [accounts, setAccounts] = useState<LinkedAccount[] | null>(null);

    useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                const [meResponse, accountsResult] = await Promise.all([
                    fetch('/api/auth/me'),
                    authClient.listAccounts(),
                ]);

                const meData = await meResponse.json();

                if (cancelled) return;

                // The cards below work without the profile too — a failed
                // /api/auth/me must not break the whole page.
                if (meResponse.ok) {
                    setProfile(meData.profile ?? null);
                    setUserEmail(meData.user?.email ?? '');
                }

                setAccounts(accountsResult.data ?? []);
            } catch (error) {
                console.error('Could not load the settings page:', error);

                if (!cancelled) setAccounts([]);
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        }

        load();

        return () => {
            cancelled = true;
        };
    }, []);

    const hasPasswordAccount =
        accounts?.some((account) => account.providerId === 'credential') ??
        false;

    const hasGoogleAccount =
        accounts?.some((account) => account.providerId === 'google') ?? false;

    async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setPasswordError('');
        setPasswordSuccess('');

        if (newPassword.length < 8) {
            setPasswordError(
                'Password must contain at least 8 characters.'
            );
            return;
        }

        if (newPassword !== confirmPassword) {
            setPasswordError('Passwords do not match.');
            return;
        }

        setPasswordSubmitting(true);

        // The Neon auth client throws on auth API errors (e.g. a wrong
        // current password) instead of resolving with { error }.
        try {
            const { error } = await authClient.changePassword({
                currentPassword,
                newPassword,
            });

            if (error) {
                setPasswordError(
                    error.message ||
                        t('account_settings_page.password_card.error')
                );
                return;
            }

            setPasswordSuccess(
                t('account_settings_page.password_card.success')
            );
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
        } catch (changePasswordError) {
            setPasswordError(
                changePasswordError instanceof Error
                    ? changePasswordError.message
                    : t('account_settings_page.password_card.error')
            );
        } finally {
            setPasswordSubmitting(false);
        }
    }

    return (
        <div className="section relative">
            <LoadingOverlay show={isLoading} />
            <div className="content-wrapper relative z-10 flex flex-col gap-[1.5625rem] py-[2rem] sm:py-[3.125rem] lg:flex-row">
                <aside className="hidden md:flex w-full shrink-0 flex-col gap-[1.5625rem] lg:w-[18.75rem]">
                    <WelcomeCard profile={profile} userEmail={userEmail} />
                    <div className="hidden lg:flex lg:flex-col gap-[1.5625rem]">
                        <BookingsNavCard />
                        <ProfileNavCard />
                        <SecurityNavCard />
                        <LogOutNavCard />
                    </div>
                </aside>

                <div className="flex flex-1 flex-col gap-[1.5625rem] min-w-0">
                    {/* Page header */}
                    <div className="flex flex-col gap-[0.3125rem]">
                        <h3>{t('account_settings_page.title')}</h3>
                        <p className="!text-[0.95rem] text-[#6B6B6B]">
                            {t('account_settings_page.description')}
                        </p>
                    </div>

                    {/* ---------------------- Change password ---------------------- */}
                    <div className="flex w-full flex-col gap-[1.25rem] rounded-[0.625rem] border border-[#D9D9D9] p-4 sm:p-[1.5625rem]">
                        <div className="flex items-center gap-[0.625rem]">
                            <KeyRound
                                size={22}
                                strokeWidth={1.5}
                                className="shrink-0 text-[#761B6F]"
                            />
                            <h4>{t('account_settings_page.password_card.title')}</h4>
                        </div>

                        <form
                            onSubmit={handleChangePassword}
                            className="flex flex-col gap-[0.9375rem]"
                        >
                            <label className="flex flex-col gap-[0.3125rem]">
                                <span className="!text-[0.8125rem] text-[#6B6B6B]">
                                    {t('account_settings_page.password_card.current_password')}
                                </span>
                                <input
                                    type="password"
                                    value={currentPassword}
                                    onChange={(event) =>
                                        setCurrentPassword(event.target.value)
                                    }
                                    required
                                    autoComplete="current-password"
                                    className={INPUT_CLASS}
                                />
                            </label>

                            <label className="flex flex-col gap-[0.3125rem]">
                                <span className="!text-[0.8125rem] text-[#6B6B6B]">
                                    {t('account_settings_page.password_card.new_password')}
                                </span>
                                <input
                                    type="password"
                                    value={newPassword}
                                    onChange={(event) =>
                                        setNewPassword(event.target.value)
                                    }
                                    required
                                    autoComplete="new-password"
                                    className={INPUT_CLASS}
                                />
                            </label>

                            <label className="flex flex-col gap-[0.3125rem]">
                                <span className="!text-[0.8125rem] text-[#6B6B6B]">
                                    {t('account_settings_page.password_card.confirm_password')}
                                </span>
                                <input
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(event) =>
                                        setConfirmPassword(event.target.value)
                                    }
                                    required
                                    autoComplete="new-password"
                                    className={INPUT_CLASS}
                                />
                            </label>

                            {passwordError && (
                                <p className="!text-[0.8125rem] text-[#8B0000]">
                                    {passwordError}
                                </p>
                            )}

                            {passwordSuccess && (
                                <p className="!text-[0.8125rem] text-green-700">
                                    {passwordSuccess}
                                </p>
                            )}

                            <div className="w-full sm:w-fit">
                                <Button
                                    variant="primary"
                                    type="submit"
                                    disabled={passwordSubmitting}
                                    className="w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {passwordSubmitting
                                        ? t('common.please_wait')
                                        : t('account_settings_page.password_card.submit')}
                                </Button>
                            </div>
                        </form>
                    </div>

                    {/* ------------------------ Login methods ---------------------- */}
                    <div className="flex w-full flex-col gap-[1.25rem] rounded-[0.625rem] border border-[#D9D9D9] p-4 sm:p-[1.5625rem]">
                        <div className="flex items-center gap-[0.625rem]">
                            <Mail
                                size={22}
                                strokeWidth={1.5}
                                className="shrink-0 text-[#761B6F]"
                            />
                            <h4>{t('account_settings_page.login_methods.title')}</h4>
                        </div>

                        {/* Email & password */}
                        <div className="flex items-center justify-between gap-[0.625rem]">
                            <div className="flex items-center gap-[0.625rem]">
                                <p className="!font-medium">
                                    {t('account_settings_page.login_methods.email_password')}
                                </p>
                            </div>
                            <StatusBadge
                                connected={hasPasswordAccount}
                                label={
                                    hasPasswordAccount
                                        ? t('account_settings_page.login_methods.connected')
                                        : t('account_settings_page.login_methods.not_connected')
                                }
                            />
                        </div>

                        {/* Google */}
                        <div className="flex flex-col gap-[0.3125rem]">
                            <div className="flex items-center justify-between gap-[0.625rem]">
                                <div className="flex items-center gap-[0.625rem]">
                                    <img
                                        src="/images/common/google.png"
                                        alt="Google"
                                        className="h-[1.25rem] w-[1.25rem] object-contain"
                                    />
                                    <p className="!font-medium">
                                        {t('account_settings_page.login_methods.google')}
                                    </p>
                                </div>
                                <StatusBadge
                                    connected={hasGoogleAccount}
                                    label={
                                        hasGoogleAccount
                                            ? t('account_settings_page.login_methods.connected')
                                            : t('account_settings_page.login_methods.not_connected')
                                    }
                                />
                            </div>

                            <p className="!text-[0.8125rem] text-[#6B6B6B]">
                                {t('account_settings_page.login_methods.link_note')}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
