// components/auth/auth-flow.tsx
'use client';

import {FormEvent, useState} from 'react';
import {useRouter} from 'next/navigation';

import {authClient} from '@/lib/auth/client';

type Mode = 'sign-in' | 'sign-up';

type Step =
  | 'email'
  | 'password'
  | 'confirm-password'
  | 'otp'
  | 'profile';

export function AuthFlow() {
  const router = useRouter();

  const [mode, setMode] = useState<Mode>('sign-in');
  const [step, setStep] = useState<Step>('email');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
    setStep('password');
  }

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearError();
    setLoading(true);

    const {error} = await authClient.signIn.email({
      email,
      password,
    });

    setLoading(false);

    if (error) {
      setError(
        error.message || 'Unable to sign in with those credentials.',
      );
      return;
    }

    router.push('/account');
    router.refresh();
  }

  async function handleSignUp(event: FormEvent<HTMLFormElement>) {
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

    const {error} = await authClient.signUp.email({
      email,
      password,

      // Neon requires a name during signup.
      // It can be updated after OTP verification.
      name: email.split('@')[0],
    });

    setLoading(false);

    if (error) {
      setError(error.message || 'Unable to create your account.');
      return;
    }

    // If “Verify at sign-up” and “Verification code” are enabled
    // in Neon Console, Neon sends the OTP automatically.
    setStep('otp');
  }

  async function handleOtpSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearError();
    setLoading(true);

    const {error} = await authClient.emailOtp.verifyEmail({
      email,
      otp,
    });

    setLoading(false);

    if (error) {
      setError(error.message || 'The verification code is invalid.');
      return;
    }

    setStep('profile');
  }

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearError();
    setLoading(true);

    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();

    // Neon supports updating standard user fields such as name.
    const {error: userError} = await authClient.updateUser({
      name: fullName,
    });

    if (userError) {
      setLoading(false);
      setError(userError.message || 'Unable to update your profile.');
      return;
    }

    // Save the phone number in your own profile table.
    const profileResponse = await fetch('/api/profile', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        phone,
      }),
    });

    setLoading(false);

    if (!profileResponse.ok) {
      setError('Your account was created, but the phone number was not saved.');
      return;
    }

    router.push('/account');
    router.refresh();
  }

  async function handleGoogleSignIn() {
    clearError();
    setLoading(true);

    try {
      await authClient.signIn.social({
        provider: 'google',
        callbackURL: '/account',
        newUserCallbackURL: '/account',
        errorCallbackURL: '/auth/sign-in',
      });
    } catch {
      setLoading(false);
      setError('Unable to continue with Google.');
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-4">
      <section className="w-full rounded-xl border p-6 shadow-sm">
        <h1 className="mb-2 text-2xl font-semibold">
          {mode === 'sign-in' ? 'Welcome back' : 'Create your account'}
        </h1>

        {error && (
          <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {step === 'email' && (
          <>
            <form onSubmit={handleEmailSubmit} className="space-y-4">
              <label className="block">
                <span className="mb-1 block text-sm">Email address</span>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  autoComplete="email"
                  className="w-full rounded-md border px-3 py-2"
                />
              </label>

              <button
                type="submit"
                className="w-full rounded-md bg-black px-4 py-2 text-white"
              >
                Continue with email
              </button>
            </form>

            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-gray-200" />
              <span className="text-sm text-gray-500">or</span>
              <div className="h-px flex-1 bg-gray-200" />
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full rounded-md border px-4 py-2"
            >
              Continue with Google
            </button>

            <p className="mt-5 text-center text-sm text-gray-600">
              {mode === 'sign-in'
                ? 'Need an account?'
                : 'Already have an account?'}{' '}
              <button
                type="button"
                onClick={() =>
                  setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')
                }
                className="font-medium underline"
              >
                {mode === 'sign-in' ? 'Sign up' : 'Sign in'}
              </button>
            </p>
          </>
        )}

        {step === 'password' && mode === 'sign-in' && (
          <form onSubmit={handleSignIn} className="space-y-4">
            <p className="text-sm text-gray-600">{email}</p>

            <label className="block">
              <span className="mb-1 block text-sm">Password</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                autoComplete="current-password"
                className="w-full rounded-md border px-3 py-2"
              />
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-black px-4 py-2 text-white"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>

            <button
              type="button"
              onClick={() => switchMode('sign-up')}
              className="w-full text-sm underline"
            >
              Create a new account instead
            </button>
          </form>
        )}

        {step === 'password' && mode === 'sign-up' && (
          <form onSubmit={handleSignUp} className="space-y-4">
            <p className="text-sm text-gray-600">{email}</p>

            <label className="block">
              <span className="mb-1 block text-sm">Password</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
                className="w-full rounded-md border px-3 py-2"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm">
                Confirm password
              </span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(event) =>
                  setConfirmPassword(event.target.value)
                }
                required
                minLength={8}
                autoComplete="new-password"
                className="w-full rounded-md border px-3 py-2"
              />
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-black px-4 py-2 text-white"
            >
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleOtpSubmit} className="space-y-4">
            <p className="text-sm text-gray-600">
              Enter the verification code sent to <strong>{email}</strong>.
            </p>

            <label className="block">
              <span className="mb-1 block text-sm">Verification code</span>
              <input
                inputMode="numeric"
                value={otp}
                onChange={(event) => setOtp(event.target.value)}
                required
                autoComplete="one-time-code"
                className="w-full rounded-md border px-3 py-2"
              />
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-black px-4 py-2 text-white"
            >
              {loading ? 'Verifying…' : 'Verify email'}
            </button>
          </form>
        )}

        {step === 'profile' && (
          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <p className="text-sm text-gray-600">
              Your email is verified. Complete your profile.
            </p>

            <label className="block">
              <span className="mb-1 block text-sm">First name</span>
              <input
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                required
                autoComplete="given-name"
                className="w-full rounded-md border px-3 py-2"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm">Last name</span>
              <input
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
                required
                autoComplete="family-name"
                className="w-full rounded-md border px-3 py-2"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm">Phone number</span>
              <input
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                required
                autoComplete="tel"
                className="w-full rounded-md border px-3 py-2"
              />
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-black px-4 py-2 text-white"
            >
              {loading ? 'Saving…' : 'Finish setup'}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
