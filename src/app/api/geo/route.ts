import { NextRequest, NextResponse } from 'next/server';
import { getCurrencyFromCountry, getLocaleFromCountry } from '@/lib/geo';

export async function GET(request: NextRequest) {
  const country =
    request.headers.get('x-vercel-ip-country') ||
    request.headers.get('x-real-ip-country') ||
    null;

  return NextResponse.json({
    country,
    detectedLocale: getLocaleFromCountry(country),
    detectedCurrency: getCurrencyFromCountry(country),
  });
}
