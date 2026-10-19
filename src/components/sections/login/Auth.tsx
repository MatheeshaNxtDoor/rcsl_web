'use client';

import {useState, useEffect, useRef, FormEvent} from 'react'
import {useRouter, useSearchParams} from 'next/navigation'

import {authClient} from '@/lib/auth/client';
import {COUNTRIES, flagUrl} from '@/lib/countries';
import Image from "next/image";
import { useTranslations } from 'next-intl';

import Button from "@/components/common/Button";
import IconButton from "@/components/common/IconButton"
import DatePicker from "@/components/common/DatePicker";



type Mode = 'index' | 'sign-in' | 'sign-up' | 'claim';

type Step =
    | 'email'
    | 'password'
    | 'create-password'
    | 'otp'
    | 'profile'
    | 'claim-otp'
    | 'claim-password';

type AuthFlowProps = {
    /** Called instead of navigating away on successful auth (modal usage). */
    onSuccess?: () => void;
    /** Where Google OAuth returns to (defaults to the current page / /account). */
    returnTo?: string;
};

export default function AuthFlow({ onSuccess, returnTo }: AuthFlowProps) {

    const router = useRouter();
    const searchParams = useSearchParams();


    const [mode, setMode] = useState<Mode>('index');
    const [step, setStep] = useState<Step>('email');

    // True when the claim screens are entered via "Forgot password?"
    // (password reset) rather than a first-time account claim — only
    // the copy differs.
    const [forgotFlow, setForgotFlow] = useState(false);

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [otp, setOtp] = useState('');
  
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [dateOfBirth, setDateOfBirth] = useState('')
    const [phone, setPhone] = useState('');
  
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [resendCooldown, setResendCooldown] = useState(0);

    const [countryIso, setCountryIso] = useState('lk');
    const [countryPickerOpen, setCountryPickerOpen] = useState(false);
    const [countryQuery, setCountryQuery] = useState('');
    const countryPickerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (resendCooldown <= 0) return;
        const timer = setTimeout(() => setResendCooldown((s) => s - 1), 1000);
        return () => clearTimeout(timer);
    }, [resendCooldown]);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (countryPickerRef.current && !countryPickerRef.current.contains(event.target as Node)) {
                setCountryPickerOpen(false);
            }
        }

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Surface a failed/cancelled Google sign-in instead of failing silently
    useEffect(() => {
        if (searchParams.get('oauth') === 'error') {
          setError('Google sign-in was cancelled or failed. Please try again.');
        }
      }, [searchParams]);

    useEffect(() => {
        if (searchParams.get('oauth') !== 'new') {
          return;
        }
      
        let cancelled = false;
      
        async function loadGoogleUser() {
          const {data, error} = await authClient.getSession();
      
          if (error || !data?.user || cancelled) {
            return;
          }
      
          const user = data.user;
          const fullName = user.name?.trim() ?? '';
      
          const nameParts = fullName.split(/\s+/).filter(Boolean);
      
          const firstName = nameParts[0] ?? '';
          const lastName = nameParts.slice(1).join(' ');
      
          setEmail(user.email ?? '');
          setFirstName(firstName);
          setLastName(lastName);
      
          // This is the important part:
          setMode('sign-up');
          setStep('profile');
        }
      
        loadGoogleUser();
      
        return () => {
          cancelled = true;
        };
      }, [searchParams]);
      

    const selectedCountry = COUNTRIES.find((country) => country.code === countryIso) ?? COUNTRIES[0];

    const normalizedQuery = countryQuery.trim().toLowerCase();
    const filteredCountries = normalizedQuery
        ? COUNTRIES.filter((country) =>
            country.name.toLowerCase().includes(normalizedQuery) ||
            country.dial.includes(normalizedQuery) ||
            country.code.includes(normalizedQuery))
        : COUNTRIES;

    function clearError() {
        setError('');
      }
    
    function switchMode(nextMode: Mode) {
        setMode(nextMode);
        setStep('password');
        clearError();
      }

    async function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        clearError();
    
        const normalizedEmail = email.trim().toLowerCase();
    
        if (!normalizedEmail) {
          setError('Enter your email address.');
          return;
        }
    
        setEmail(normalizedEmail);
        setLoading(true);
        const response = await fetch('/api/auth/check-email', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              email,
            }),
          }).catch(() => null);
          
          const result = response
            ? await response.json().catch(() => null)
            : null;

          setLoading(false);

          if (!result) {
            setError('Unable to check the email address. Please try again.');
            return;
          }

          setForgotFlow(false);

          if (result.exists && result.accountClaimed === false) {
            // Force-created account (guest checkout / HQ webhook) with no
            // password yet — claim it: an OTP proves email ownership, then
            // the user creates a password. The OTP is sent right away.
            setMode('claim');
            setStep('claim-otp');
            await sendClaimOtp();
          } else if (result.exists) {
            // Existing account
            setMode('sign-in')
            setStep('password');
          } else {
            // New account
            setMode('sign-up')
            setStep('create-password');
          }
    }

    async function handleSignIn(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        clearError();
        setLoading(true);
    
        // The Neon auth client throws on auth API errors (e.g. a wrong
        // password) instead of resolving with { error } — catch keeps the
        // button from locking and surfaces the message.
        try {
          const {error} = await authClient.signIn.email({
            email,
            password,
          });

          if (error) {
            setError(
              error.message || 'Unable to sign in with those credentials.',
            );
            return;
          }

          if (onSuccess) {
            onSuccess();
            return;
          }

          router.push('/account');
          router.refresh();
        } catch (signInError) {
          setError(
            signInError instanceof Error
              ? signInError.message
              : 'Unable to sign in with those credentials.',
          );
        } finally {
          setLoading(false);
        }
    }

    async function handleSignUp(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        clearError();

        console.log('[AuthFlow] handleSignUp triggered', {email, passwordLength: password.length, confirmPasswordLength: confirmPassword.length});

        if (password.length < 8) {
          console.warn('[AuthFlow] Validation failed: password shorter than 8 characters');
          setError('Password must contain at least 8 characters.');
          return;
        }

        if (password !== confirmPassword) {
          console.warn('[AuthFlow] Validation failed: passwords do not match');
          setError('Passwords do not match.');
          return;
        }

        setLoading(true);

        // The Neon auth client throws on API errors — see handleSignIn.
        try {
          const {error} = await authClient.signUp.email({
            email,
            password,

            // Neon requires a name during signup.
            // It can be updated after OTP verification.
            name: email.split('@')[0],
          });

          if (error) {
            console.error('[AuthFlow] signUp.email failed:', error);
            setError(error.message || 'Unable to create your account.');
            return;
          }

          console.log('[AuthFlow] signUp.email succeeded, moving to OTP step');

          // If “Verify at sign-up” and “Verification code” are enabled
          // in Neon Console, Neon sends the OTP automatically.
          setResendCooldown(60);
          setStep('otp');
        } catch (signUpError) {
          console.error('[AuthFlow] signUp.email threw:', signUpError);
          setError(
            signUpError instanceof Error
              ? signUpError.message
              : 'Unable to create your account.',
          );
        } finally {
          setLoading(false);
        }
    }

    async function handleOtpResend() {
        clearError();
        setLoading(true);

        // The Neon auth client throws on API errors — see handleSignIn.
        try {
          const {error: authError} = await authClient.emailOtp.sendVerificationOtp({
              email,
              type: 'email-verification',
            });

          if (authError) {
            setError(authError.message || t('login_page.account_verification.resend_failed'));
            return;
          }

          setResendCooldown(60);
        } catch (resendError) {
          setError(
            resendError instanceof Error
              ? resendError.message
              : t('login_page.account_verification.resend_failed'),
          );
        } finally {
          setLoading(false);
        }
    }

    async function handleOtpSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        clearError();
        setLoading(true);
    
        // The Neon auth client throws on API errors — see handleSignIn.
        try {
          const {error} = await authClient.emailOtp.verifyEmail({
            email,
            otp,
          });

          if (error) {
            setError(error.message || 'The verification code is invalid.');
            return;
          }

          setStep('profile');
        } catch (otpError) {
          setError(
            otpError instanceof Error
              ? otpError.message
              : 'The verification code is invalid.',
          );
        } finally {
          setLoading(false);
        }
      }

    async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        clearError();

        if (!dateOfBirth) {
          setError(t('login_page.create_account.select_date'));
          return;
        }

        setLoading(true);
    
        const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
    
        // The Neon auth client throws on API errors — see handleSignIn.
        // The fetch below manages its own loading state, so this catch
        // resets it before bailing out.
        try {
          // Neon supports updating standard user fields such as name.
          const {error: userError} = await authClient.updateUser({
            name: fullName,
          });

          if (userError) {
            setLoading(false);
            setError(userError.message || 'Unable to update your profile.');
            return;
          }
        } catch (updateError) {
          setLoading(false);
          setError(
            updateError instanceof Error
              ? updateError.message
              : 'Unable to update your profile.',
          );
          return;
        }
    
        // Save the phone number in your own profile table.
        const profileResponse = await fetch('/api/auth/complete-profile', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            firstName,
            lastName,
            dateOfBirth,
            phone: `${selectedCountry.dial}${phone}`,
          }),
        }).catch(() => null);

        const result = profileResponse
          ? await profileResponse.json().catch(() => null)
          : null;
    
        setLoading(false);
    
        if (!result || !profileResponse?.ok) {
            setError(result?.error ?? 'Unable to save your profile.');
            return;
          }
    
        if (onSuccess) {
          onSuccess();
          return;
        }

        router.push('/account');
        router.refresh();
      }

    // Sends the OTP that lets a force-created user claim their account.
    // Also used as the resend action on the claim screen.
    async function sendClaimOtp() {
        setLoading(true);

        // The Neon auth client throws on API errors — see handleSignIn.
        try {
          const {error: otpError} = await authClient.forgetPassword.emailOtp({
            email,
          });

          setResendCooldown(60);

          if (otpError) {
            setError(otpError.message || 'Unable to send the verification code.');
          }
        } catch (otpSendError) {
          setError(
            otpSendError instanceof Error
              ? otpSendError.message
              : 'Unable to send the verification code.',
          );
        } finally {
          setLoading(false);
        }
    }

    async function handleClaimOtpSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        clearError();
        setLoading(true);

        // Validate the code before showing the password step, so a wrong
        // code fails early instead of after the user typed a password.
        // The Neon auth client throws on API errors — see handleSignIn.
        try {
          const {error} = await authClient.emailOtp.checkVerificationOtp({
            email,
            otp,
            type: 'forget-password',
          });

          if (error) {
            setError(error.message || 'The verification code is invalid.');
            return;
          }

          setStep('claim-password');
        } catch (claimOtpError) {
          setError(
            claimOtpError instanceof Error
              ? claimOtpError.message
              : 'The verification code is invalid.',
          );
        } finally {
          setLoading(false);
        }
    }

    async function handleClaimPasswordSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        clearError();

        if (password.length < 8) {
          setError('Password must contain at least 8 characters.');
          return;
        }

        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          return;
        }

        setLoading(true);

        // The Neon auth client throws on API errors — see handleSignIn.
        // The claim-account fetch below is failure-safe on its own.
        try {
          const {error: resetError} = await authClient.emailOtp.resetPassword({
            email,
            otp,
            password,
          });

          if (resetError) {
            setLoading(false);
            setError(resetError.message || 'Unable to set your password.');
            return;
          }

          // Sign in right away with the password that was just created.
          const {error: signInError} = await authClient.signIn.email({
            email,
            password,
          });

          if (signInError) {
            setLoading(false);
            setError(
              signInError.message ||
                'Password set, but sign-in failed. Please sign in.',
            );
            return;
          }
        } catch (claimError) {
          setLoading(false);
          setError(
            claimError instanceof Error
              ? claimError.message
              : 'Unable to set your password.',
          );
          return;
        }

        // The account now has a password — close the pending claim.
        await fetch('/api/auth/claim-account', {
          method: 'POST',
        }).catch(() => {});

        setLoading(false);

        if (onSuccess) {
          onSuccess();
          return;
        }

        router.push('/account');
        router.refresh();
    }

    // Forgot-password flow for accounts that already have a password.
    // Neon Auth only offers the OTP-based reset (no email-link flow),
    // so this reuses the claim screens with password-reset copy.
    async function handleForgotPassword() {
        clearError();
        setForgotFlow(true);
        setMode('claim');
        setStep('claim-otp');
        await sendClaimOtp();
    }


      async function handleGoogleSignIn() {
        clearError();
        setLoading(true);

        const returnToTarget =
          returnTo ||
          new URLSearchParams(window.location.search).get('returnTo') ||
          '/account';

        // Drop stale OAuth params (?oauth / ?returnTo) left over from a
        // previous attempt, so a retry can't poison the next round-trip
        // (a stale oauth=error would flag a successful sign-in as failed).
        const stripOAuthParams = (value: string) => {
          try {
            const url = new URL(value, window.location.origin);
            url.searchParams.delete('oauth');
            url.searchParams.delete('returnTo');
            return url.pathname + url.search;
          } catch {
            return value;
          }
        };

        const cleanedReturnTo = stripOAuthParams(returnToTarget);
        const safeReturnTo =
          cleanedReturnTo.startsWith('/') && !cleanedReturnTo.startsWith('//')
            ? cleanedReturnTo
            : '/account';

        // Preserve the current page AND its query (reservation criteria, cart)
        const currentPathAndSearch = stripOAuthParams(
          window.location.pathname + window.location.search,
        );

        // New Google user returns with ?oauth=new to finish the profile.
        const newUserUrl = new URL(
          currentPathAndSearch,
          window.location.origin,
        );

        newUserUrl.searchParams.set('oauth', 'new');

        // The URL above already carries this page's full query string — only
        // add returnTo when it points somewhere else (e.g. the /auth page).
        // Duplicating the whole query inside returnTo bloats the OAuth state
        // past the cookie size limit and silently breaks the round-trip.
        if (safeReturnTo !== currentPathAndSearch) {
          newUserUrl.searchParams.set('returnTo', safeReturnTo);
        }

        // Failed/cancelled OAuth returns with ?oauth=error.
        const errorUrl = new URL(
          currentPathAndSearch,
          window.location.origin,
        );

        errorUrl.searchParams.set('oauth', 'error');

        console.group('[Google Auth Debug]');
        console.log('Existing user callback:', `${window.location.origin}${safeReturnTo}`);
        console.log('New user callback:', newUserUrl.toString());
        console.log('Error callback:', errorUrl.toString());
        console.groupEnd();
      
        try {
          const result = await authClient.signIn.social({
            provider: 'google',

            // Existing Google user goes directly back to the original page.
            callbackURL: `${window.location.origin}${safeReturnTo}`,

            // New Google user returns with ?oauth=new to finish the profile.
            newUserCallbackURL: newUserUrl.toString(),

            // Failed/cancelled OAuth returns with ?oauth=error.
            errorCallbackURL: errorUrl.toString(),
          });

          // signIn.social resolves with { data, error } — it only throws on
          // network failure. Surface an initiation error instead of leaving
          // the button stuck in the loading state.
          if (result?.error) {
            console.error('[Google Auth] Initiation error:', result.error);
            setLoading(false);
            setError(
              result.error.message || 'Unable to continue with Google.'
            );
          }
        } catch (error) {
          console.error('[Google Auth] OAuth start failed:', error);

          setLoading(false);
          setError('Unable to continue with Google.');
        }
      }
      
      
    
    const t =  useTranslations('')



    return (
        <div className="w-fit-content h-fit-content flex flex-col justify-center items-top relative">
            <div className="flex flex-col justify-center items-center relative pb-[0.625rem]">
                            <Image
                              src="/images/common/logo.png"
                              alt="Rental Cars Sri Lanka Logo"
                              width={91}
                              height={63}
                              className="w-[6.6875rem] h-auto object-contain"
                            />
            </div>



            {error && (
                <p className="text-center text-red-600 pb-[0.625rem]">{error}</p>
            )}

            {step === 'email' && (
                <>
                    <form onSubmit={handleEmailSubmit} className="gap-[0.9375rem] relative flex flex-col items-center justify-center">
                        <h3 className="text-center text-black">{t("login_page.email_page.title")}</h3>
                            <label className='block relative relative pt-[0.9375rem]'>
                                {/*<span className="mb-1 block text-[1rem]"> Email Address</span>*/}
                                <input type="email"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                required
                                autoComplete="email"
                                placeholder={t('common.email')}
                                className="w-[21.875rem] relative h-[2.625rem] p-[0.625rem] rounded-[0.3125rem] border border-[#D9D9D9]"
                                />
                            </label>
                            <Button variant="primary" className="!w-full !max-w-[21.875rem] disabled:opacity-50 disabled:cursor-not-allowed" type="submit" disabled={loading}>{loading ? t('common.please_wait') : t('common.cta_continue')}</Button>

                            <div className="max-w-[21.875rem] w-full relative flex flex-row items-center justify-center gap-[0.625rem]">
                                <div className="w-full h-[0.0625rem] bg-[#D9D9D9]"></div>
                                <p className="text-black !font-medium">Or</p>
                                <div className="w-full h-[0.0625rem] bg-[#D9D9D9]"></div>
                            </div>
                            <IconButton
                                icon="/images/common/google.png"
                                iconAlt="Google"
                                onClick={handleGoogleSignIn}
                                disabled={loading}
                                className="!w-full !max-w-[21.875rem]"
                                >
                                {loading ? "Connecting..." :  t('login_page.email_page.google_button')}
                            </IconButton>

                    </form>
                </>
            )}

            {step === 'password' && mode === 'sign-in' && (
                <>
                <form onSubmit={handleSignIn} className="gap-[0.9375rem] relative flex flex-col items-center justify-center">
                    <h3 className="text-center text-black">{t("login_page.password_page.title")}</h3>
                    <p className="text-center text-black">{t("login_page.password_page.description")}</p>
                        <label className='block relative relative pt-[0.9375rem]'>
                            {/*<span className="mb-1 block text-[1rem]"> Email Address</span>*/}
                            <input type="password"
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            required
                            autoComplete="current-password"
                            placeholder={t('common.password')}
                            className="w-[21.875rem] relative h-[2.625rem] p-[0.625rem] rounded-[0.3125rem] border border-[#D9D9D9]"
                            />
                        </label>
                        <Button variant="primary" className="!w-full !max-w-[21.875rem] disabled:opacity-50 disabled:cursor-not-allowed" type="submit" disabled={loading}>{loading ? t('common.please_wait') : t('common.cta_continue')}</Button>

                        <button
                            type="button"
                            onClick={handleForgotPassword}
                            disabled={loading}
                            className="underline font-medium disabled:no-underline disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {t('login_page.password_page.forgot_password')}
                        </button>

                </form>
            </>
            )}

            {step === 'create-password' && mode === 'sign-up' && (
                <>
                <form onSubmit={handleSignUp} className="gap-[0.9375rem] relative flex flex-col items-center justify-center">
                    <h3 className="text-center text-black">{t("login_page.create_password.title")}</h3>
                    <p className="text-center text-black">{t("login_page.create_password.description")}</p>
                        <label className='block relative relative pt-[0.9375rem]'>
                            {/*<span className="mb-1 block text-[1rem]"> Email Address</span>*/}
                            <input type="password"
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            required
                            autoComplete="new-password"
                            placeholder={t('common.password')}
                            className="w-[21.875rem] relative h-[2.625rem] p-[0.625rem] rounded-[0.3125rem] border border-[#D9D9D9]"
                            />
                        </label>
                        <label className='block relative relative pt-[0.9375rem]'>
                            {/*<span className="mb-1 block text-[1rem]"> Email Address</span>*/}
                            <input type="password"
                            value={confirmPassword}
                            onChange={(event) => setConfirmPassword(event.target.value)}
                            required
                            autoComplete="new-password"
                            placeholder={t('login_page.create_password.confirm_password')}
                            className="w-[21.875rem] relative h-[2.625rem] p-[0.625rem] rounded-[0.3125rem] border border-[#D9D9D9]"
                            />
                        </label>
                        <Button variant="primary" className="!w-full !max-w-[21.875rem] disabled:opacity-50 disabled:cursor-not-allowed" type="submit" disabled={loading}>{loading ? t('common.please_wait') : t('common.cta_continue')}</Button>

                </form>
            </>
            )}

            {step === 'otp' && mode === 'sign-up' && (
                <>
                <form onSubmit={handleOtpSubmit} className="gap-[0.9375rem] relative flex flex-col items-center justify-center">
                    <h3 className="text-center text-black">{t("login_page.account_verification.title")}</h3>
                    <p className="text-center text-black max-w-[21rem]">{t("login_page.account_verification.description", {email})}</p>
                        <label className='block relative relative pt-[0.9375rem]'>
                            {/*<span className="mb-1 block text-[1rem]"> Email Address</span>*/}
                            <input type="text"
                            value={otp}
                            onChange={(event) => setOtp(event.target.value)}
                            required
                            inputMode="numeric"
                            pattern="[0-9]*"
                            maxLength={6}
                            autoComplete="one-time-code"
                            placeholder={t('login_page.account_verification.otp_code')}
                            className="w-[21.875rem] relative h-[2.625rem] p-[0.625rem] rounded-[0.3125rem] border border-[#D9D9D9]"
                            />
                        </label>
                        <Button variant="primary" className="!w-full !max-w-[21.875rem] disabled:opacity-50 disabled:cursor-not-allowed" type="submit" disabled={loading}>{loading ? t('common.please_wait') : t('common.cta_continue')}</Button>

                        <p className="text-center text-black">
                            {t.rich('login_page.account_verification.resend_otp', {
                                resend_trigger: (chunks) => (
                                    <button
                                        type="button"
                                        onClick={handleOtpResend}
                                        disabled={loading || resendCooldown > 0}
                                        className="underline font-medium disabled:no-underline disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {chunks}
                                    </button>
                                ),
                            })}
                        </p>
                        {resendCooldown > 0 && (
                            <p className="text-center text-black text-sm opacity-60">
                                {t('login_page.account_verification.resend_cooldown', {seconds: resendCooldown})}
                            </p>
                        )}

                </form>
            </>
            )}

            {step === 'claim-otp' && mode === 'claim' && (
                <>
                <form onSubmit={handleClaimOtpSubmit} className="gap-[0.9375rem] relative flex flex-col items-center justify-center">
                    <h3 className="text-center text-black">{forgotFlow ? t("login_page.reset_password.otp_title") : t("login_page.claim_account.title")}</h3>
                    <p className="text-center text-black max-w-[21rem]">{forgotFlow ? t("login_page.reset_password.otp_description", {email}) : t("login_page.claim_account.description", {email})}</p>
                        <label className='block relative relative pt-[0.9375rem]'>
                            <input type="text"
                            value={otp}
                            onChange={(event) => setOtp(event.target.value)}
                            required
                            inputMode="numeric"
                            pattern="[0-9]*"
                            maxLength={6}
                            autoComplete="one-time-code"
                            placeholder={t('login_page.account_verification.otp_code')}
                            className="w-[21.875rem] relative h-[2.625rem] p-[0.625rem] rounded-[0.3125rem] border border-[#D9D9D9]"
                            />
                        </label>
                        <Button variant="primary" className="!w-full !max-w-[21.875rem] disabled:opacity-50 disabled:cursor-not-allowed" type="submit" disabled={loading}>{loading ? t('common.please_wait') : t('common.cta_continue')}</Button>

                        <p className="text-center text-black">
                            {t.rich('login_page.account_verification.resend_otp', {
                                resend_trigger: (chunks) => (
                                    <button
                                        type="button"
                                        onClick={sendClaimOtp}
                                        disabled={loading || resendCooldown > 0}
                                        className="underline font-medium disabled:no-underline disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {chunks}
                                    </button>
                                ),
                            })}
                        </p>
                        {resendCooldown > 0 && (
                            <p className="text-center text-black text-sm opacity-60">
                                {t('login_page.account_verification.resend_cooldown', {seconds: resendCooldown})}
                            </p>
                        )}

                </form>
                </>
            )}

            {step === 'claim-password' && mode === 'claim' && (
                <>
                <form onSubmit={handleClaimPasswordSubmit} className="gap-[0.9375rem] relative flex flex-col items-center justify-center">
                    <h3 className="text-center text-black">{forgotFlow ? t("login_page.reset_password.new_password_title") : t("login_page.claim_account.password_title")}</h3>
                    <p className="text-center text-black max-w-[21rem]">{forgotFlow ? t("login_page.reset_password.new_password_description") : t("login_page.claim_account.password_description")}</p>
                        <label className='block relative relative pt-[0.9375rem]'>
                            <input type="password"
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            required
                            autoComplete="new-password"
                            placeholder={t('common.password')}
                            className="w-[21.875rem] relative h-[2.625rem] p-[0.625rem] rounded-[0.3125rem] border border-[#D9D9D9]"
                            />
                        </label>
                        <label className='block relative relative pt-[0.9375rem]'>
                            <input type="password"
                            value={confirmPassword}
                            onChange={(event) => setConfirmPassword(event.target.value)}
                            required
                            autoComplete="new-password"
                            placeholder={t('login_page.create_password.confirm_password')}
                            className="w-[21.875rem] relative h-[2.625rem] p-[0.625rem] rounded-[0.3125rem] border border-[#D9D9D9]"
                            />
                        </label>
                        <Button variant="primary" className="!w-full !max-w-[21.875rem] disabled:opacity-50 disabled:cursor-not-allowed" type="submit" disabled={loading}>{loading ? t('common.please_wait') : t('common.cta_continue')}</Button>

                </form>
                </>
            )}

            {step === 'profile' && mode === 'sign-up' && (
                <>
                <form onSubmit={handleProfileSubmit} className="gap-[0.9375rem] relative flex flex-col items-center justify-center">
                    <h3 className="text-center text-black">{t("login_page.create_account.title")}</h3>
                    <p className="text-center text-black">{t("login_page.create_account.description")}</p>
                    <div className="relative flex flex-col items-center-justify-center gap-[0.6rem] mt-[1rem]">
                        <p className="text-black !font-medium !text-[1.125rem]">{t('login_page.create_account.legal_name.title')}</p>
                        <div className="flex flex-col gap-[0.625rem] justify-center items-center">
                            <label className='block relative relative'>
                                <input type="text"
                                value={firstName}
                                onChange={(event) => setFirstName(event.target.value)}
                                required
                                autoComplete="given-name"
                                placeholder={t('common.first_name')}
                                className="w-[21.875rem] relative h-[2.625rem] p-[0.625rem] rounded-[0.3125rem] border border-[#D9D9D9]"
                                />
                            </label>
                            <label className='block relative relative'>
                                <input type="text"
                                value={lastName}
                                onChange={(event) => setLastName(event.target.value)}
                                required
                                autoComplete="family-name"
                                placeholder={t('common.last_name')}
                                className="w-[21.875rem] relative h-[2.625rem] p-[0.625rem] rounded-[0.3125rem] border border-[#D9D9D9]"
                                />
                            </label>
                        </div>
                        <p className="text-black relative w-full max-w-[21rem] !text-[0.95rem]">{t('login_page.create_account.legal_name.description')}</p>
                        <p className="text-black !font-medium !text-[1.125rem] mt-[0.625rem]">{t('common.date_of_birth')}</p>
                        <div className="flex flex-col gap-[0.625rem] justify-center items-center">
                        <DatePicker
                            value={dateOfBirth}
                            onChange={setDateOfBirth}
                            min="1900-01-01"
                            max={new Date().toLocaleDateString('en-CA')}
                            placeholder={t('login_page.create_account.select_date')}
                            className="w-[21.875rem]"
                        />

                        </div>
                        <p className="text-black !font-medium !text-[1.125rem] mt-[0.95rem]">{t('common.phone_number')}</p>
                        <div className="flex flex-row gap-[0.625rem] w-[21.875rem]">
                            <div className="relative shrink-0" ref={countryPickerRef}>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setCountryPickerOpen((open) => !open);
                                        setCountryQuery('');
                                    }}
                                    aria-haspopup="listbox"
                                    aria-expanded={countryPickerOpen}
                                    className="flex items-center gap-[0.375rem] h-[2.625rem] px-[0.625rem] rounded-[0.3125rem] border border-[#D9D9D9] bg-white"
                                >
                                    <img
                                        src={flagUrl(selectedCountry.code, 40)}
                                        srcSet={`${flagUrl(selectedCountry.code, 80)} 2x`}
                                        alt={selectedCountry.name}
                                        className="w-[1.25rem] h-[0.9375rem] object-cover rounded-[0.125rem]"
                                    />
                                    <span className="text-black">{selectedCountry.dial}</span>
                                    <svg
                                        viewBox="0 0 12 12"
                                        fill="none"
                                        className={`w-[0.75rem] h-[0.75rem] text-black transition-transform ${countryPickerOpen ? 'rotate-180' : ''}`}
                                    >
                                        <path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                </button>
                                {countryPickerOpen && (
                                    <div
                                        role="listbox"
                                        className="absolute left-0 z-20 mt-[0.25rem] w-[16rem] max-h-[15rem] overflow-y-auto rounded-[0.3125rem] border border-[#D9D9D9] bg-white shadow-[0_0.5rem_1.5rem_rgba(0,0,0,0.12)]"
                                    >
                                        <div className="sticky top-0 bg-white p-[0.5rem] border-b border-[#D9D9D9]">
                                            <input
                                                type="text"
                                                value={countryQuery}
                                                onChange={(event) => setCountryQuery(event.target.value)}
                                                placeholder={t('common.search_country')}
                                                className="w-full h-[2.25rem] px-[0.625rem] rounded-[0.3125rem] border border-[#D9D9D9]"
                                            />
                                        </div>
                                        {filteredCountries.length === 0 && (
                                            <p className="px-[0.75rem] py-[0.75rem] text-black opacity-60">{t('common.no_countries_found')}</p>
                                        )}
                                        {filteredCountries.map((country) => (
                                            <button
                                                key={country.code}
                                                type="button"
                                                role="option"
                                                aria-selected={country.code === countryIso}
                                                onClick={() => {
                                                    setCountryIso(country.code);
                                                    setCountryPickerOpen(false);
                                                    setCountryQuery('');
                                                }}
                                                className={`flex w-full items-center gap-[0.625rem] px-[0.75rem] py-[0.5rem] text-left hover:bg-[#F5F5F5] ${country.code === countryIso ? 'bg-[#F0F0F0]' : 'bg-white'}`}
                                            >
                                                <img
                                                    src={flagUrl(country.code, 40)}
                                                    srcSet={`${flagUrl(country.code, 80)} 2x`}
                                                    alt={country.name}
                                                    loading="lazy"
                                                    className="w-[1.25rem] h-[0.9375rem] object-cover rounded-[0.125rem]"
                                                />
                                                <span className="flex-1 text-black">{country.name}</span>
                                                <span className="text-black opacity-60">{country.dial}</span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <input
                                type="tel"
                                value={phone}
                                onChange={(event) => setPhone(event.target.value.replace(/[^\d]/g, ''))}
                                required
                                inputMode="tel"
                                autoComplete="tel-national"
                                placeholder={t('common.phone_number')}
                                className="flex-1 min-w-0 h-[2.625rem] p-[0.625rem] rounded-[0.3125rem] border border-[#D9D9D9]"
                            />
                        </div>
                        <Button variant="primary" className="!w-full !max-w-[21.875rem] disabled:opacity-50 disabled:cursor-not-allowed" type="submit" disabled={loading}>{loading ? t('common.please_wait') : t('common.cta_continue')}</Button>
                    </div>

                </form>
            </>
            )}

        </div>
    )
}