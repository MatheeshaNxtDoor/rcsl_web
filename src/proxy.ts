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

  const intlResponse = intlMiddleware(request);

  // If next-intl needs to redirect or rewrite the URL, preserve that response.
  if (intlResponse.status >= 300 && intlResponse.status < 400) {
    return intlResponse;
  }

  // Protect only account routes.
  if (isAccountRoute) {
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
