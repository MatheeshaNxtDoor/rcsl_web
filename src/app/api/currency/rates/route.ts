import { NextResponse } from 'next/server';
import { FALLBACK_RATES, SUPPORTED_CURRENCIES } from '@/lib/currency';

export const revalidate = 3600; // Cache for 1 hour

export async function GET() {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD', {
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      throw new Error(`Exchange rate API returned ${res.status}`);
    }

    const data = await res.json();
    const liveRates: Record<string, number> = {};

    SUPPORTED_CURRENCIES.forEach(({ code }) => {
      liveRates[code] =
        typeof data.rates?.[code] === 'number'
          ? data.rates[code]
          : FALLBACK_RATES[code] ?? 1;
    });

    return NextResponse.json({
      success: true,
      base: 'USD',
      rates: liveRates,
      timestamp: data.time_last_update_unix ?? Date.now(),
    });
  } catch (error) {
    console.error('Failed to fetch live exchange rates, using fallbacks:', error);
    return NextResponse.json({
      success: true,
      base: 'USD',
      rates: FALLBACK_RATES,
      timestamp: Date.now(),
      fallback: true,
    });
  }
}
