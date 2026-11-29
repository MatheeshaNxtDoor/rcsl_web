import { NextResponse } from 'next/server';
import { FALLBACK_RATES, SUPPORTED_CURRENCIES } from '@/lib/currency';

export const revalidate = 3600; // Cache for 1 hour

interface HqCurrencyItem {
  code: string;
  label: string;
  exchange_rate: string;
}

interface HqCurrenciesResponse {
  success: boolean;
  status_code?: number;
  data?: HqCurrencyItem[];
}

export async function GET() {
  const hqUrl = process.env.RESERVATION_API_URL;
  const hqKey = process.env.RESERVATION_API_KEY;

  try {
    if (!hqUrl || !hqKey) {
      throw new Error('HQ API credentials not configured');
    }

    const res = await fetch(`${hqUrl}/currencies`, {
      headers: {
        Authorization: `Basic ${hqKey}`,
      },
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      throw new Error(`HQ Currency API returned status ${res.status}`);
    }

    const json: HqCurrenciesResponse = await res.json();
    const hqRatesMap: Record<string, number> = {};

    if (Array.isArray(json.data)) {
      for (const item of json.data) {
        const rate = parseFloat(item.exchange_rate);
        if (!isNaN(rate)) {
          hqRatesMap[item.code.toUpperCase()] = rate;
        }
      }
    }

    const liveRates: Record<string, number> = {};
    SUPPORTED_CURRENCIES.forEach(({ code }) => {
      liveRates[code] = hqRatesMap[code] ?? FALLBACK_RATES[code] ?? 1;
    });

    return NextResponse.json(
      {
        success: true,
        base: 'USD',
        rates: liveRates,
        timestamp: Date.now(),
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
        },
      }
    );
  } catch (error) {
    console.error('Failed to fetch live exchange rates from HQ, using fallbacks:', error);
    return NextResponse.json(
      {
        success: true,
        base: 'USD',
        rates: FALLBACK_RATES,
        timestamp: Date.now(),
        fallback: true,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        },
      }
    );
  }
}
