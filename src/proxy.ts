// proxy.ts
import {NextRequest} from 'next/server';
import createMiddleware from 'next-intl/middleware';

import {routing} from '../i18n/routing';
import {auth} from '@/lib/auth/server';

const intlMiddleware = createMiddleware(routing);

const authMiddleware = auth.middleware({
  // Redirect unauthenticated users to the sign-in page
  loginUrl: '/auth/sign-in',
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

export default function proxy(request: NextRequest) {
  const {pathname} = request.nextUrl;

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
  if (isAccountRoute || isOAuthReturn) {
    return authMiddleware(request);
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
