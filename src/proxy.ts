// proxy.ts
import { NextRequest } from 'next/server';
import createMiddleware from 'next-intl/middleware';

import { routing } from '../i18n/routing';
import { auth } from '@/lib/auth/server';

const intlMiddleware = createMiddleware(routing);

const authMiddleware = auth.middleware({
  // Redirect unauthenticated users to the sign-in page
  loginUrl: '/auth',
});

// Neon Auth appends this param to the OAuth callbackURL when returning from
// the provider. The session-cookie exchange (verifier + challenge cookie ->
// session_token) only happens inside auth.middleware, so any request carrying
// it must pass through there — no matter which page the callback landed on.
const OAUTH_VERIFIER_PARAM = 'neon_auth_session_verifier';

// Challenge cookies set at OAuth initiation (one canonical, one legacy
// misspelling); the middleware only exchanges when one of them is present.
const OAUTH_CHALLENGE_COOKIES = [
  '__Secure-neon-auth.session_challenge',
  '__Secure-neon-auth.session_challange',
];

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Supports both:
  // /account
  // /account/settings
  // /en/account
  // /en/account/settings
  const isAccountRoute =
    pathname === '/account' ||
    pathname.startsWith('/account/') ||
    routing.locales.some(
      (locale) =>
        pathname === `/${locale}/account` ||
        pathname.startsWith(`/${locale}/account/`),
    );

  // Protect admin routes at the proxy layer so they can never be reached
  // without a valid session, regardless of whether the layout runs.
  const isAdminRoute =
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    routing.locales.some(
      (locale) =>
        pathname === `/${locale}/admin` ||
        pathname.startsWith(`/${locale}/admin/`),
    );

  // OAuth return from the provider (e.g. Google sign-in started in the
  // reservation modal, whose callbackURL is /reserve, not /account).
  const isOAuthReturn =
    request.nextUrl.searchParams.has(OAUTH_VERIFIER_PARAM) &&
    OAUTH_CHALLENGE_COOKIES.some((name) => request.cookies.has(name));

  const intlResponse = intlMiddleware(request);

  // If next-intl needs to redirect or rewrite the URL, preserve that response.
  if (intlResponse.status >= 300 && intlResponse.status < 400) {
    return intlResponse;
  }

  // Protect account routes; run the OAuth session exchange on OAuth returns.
  if (isAccountRoute || isAdminRoute || isOAuthReturn) {
    const authResponse = await authMiddleware(request);

    // Unauthenticated (login redirect) or an OAuth flow step: auth wins.
    if (authResponse.headers.has('location')) {
      return authResponse;
    }

    // Authenticated: serve the intl response — its request headers carry the
    // locale next-intl resolves from — and keep the cookies the auth
    // middleware set (session refresh / OAuth session exchange). Returning
    // the auth response here dropped next-intl's locale header, which forced
    // /{locale}/account to always render in the default locale.
    // (Raw headers: the auth middleware appends Set-Cookie after building its
    // response, so response.cookies.getAll() would not see them.)
    for (const cookie of authResponse.headers.getSetCookie()) {
      intlResponse.headers.append('set-cookie', cookie);
    }
  }

  return intlResponse;
}

export const config = {
  matcher: [
    // Run on all application routes except API, Next.js internals,
    // Vercel internals, and static files.
    '/((?!api|trpc|_next|_vercel|.*\\..*).*)',
  ],
};
