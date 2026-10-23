'use client';

import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import {
  CurrencyInfo,
  SUPPORTED_CURRENCIES,
  FALLBACK_RATES,
  CURRENCIES_BY_CODE,
} from '@/lib/currency';
import { formatPrice } from '@/lib/format-price';

interface CurrencyContextValue {
  selectedCurrency: string;
  setSelectedCurrency: (code: string) => void;
  currencyInfo: CurrencyInfo;
  supportedCurrencies: CurrencyInfo[];
  rates: Record<string, number>;
  loadingRates: boolean;
  convert: (amountInUSD: number) => number;
  formatCurrency: (
    amountInUSD: number | string | null | undefined,
    overrideDecimals?: number
  ) => string;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

const STORAGE_KEY = 'rcsl_selected_currency';

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [selectedCurrency, setSelectedCurrencyState] = useState<string>('USD');
  const [rates, setRates] = useState<Record<string, number>>(FALLBACK_RATES);
  const [loadingRates, setLoadingRates] = useState<boolean>(true);

  // Restore saved currency from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && CURRENCIES_BY_CODE.has(saved)) {
        setSelectedCurrencyState(saved);
      }
    } catch {
      // localStorage may fail in private mode
    }
  }, []);

  // Fetch live exchange rates
  useEffect(() => {
    let isMounted = true;
    async function loadRates() {
      try {
        const res = await fetch('/api/currency/rates');
        if (!res.ok) throw new Error('Failed to fetch rates');
        const data = await res.json();
        if (isMounted && data.rates) {
          setRates(data.rates);
        }
      } catch (err) {
        console.error('Error loading currency rates:', err);
      } finally {
        if (isMounted) setLoadingRates(false);
      }
    }

    loadRates();
    return () => {
      isMounted = false;
    };
  }, []);

  const setSelectedCurrency = (code: string) => {
    if (!CURRENCIES_BY_CODE.has(code)) return;
    setSelectedCurrencyState(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // Ignore storage errors
    }
  };

  const currencyInfo = useMemo(() => {
    return CURRENCIES_BY_CODE.get(selectedCurrency) ?? SUPPORTED_CURRENCIES[0];
  }, [selectedCurrency]);

  const convert = useMemo(() => {
    return (amountInUSD: number): number => {
      const rate = rates[selectedCurrency] ?? 1;
      return amountInUSD * rate;
    };
  }, [rates, selectedCurrency]);

  const formatCurrency = useMemo(() => {
    return (
      amountInUSD: number | string | null | undefined,
      overrideDecimals?: number
    ): string => {
      if (amountInUSD === null || amountInUSD === undefined || amountInUSD === '') {
        return '';
      }
      const rawNum = typeof amountInUSD === 'string' ? parseFloat(amountInUSD) : amountInUSD;
      if (Number.isNaN(rawNum)) return String(amountInUSD);

      const rate = rates[selectedCurrency] ?? 1;
      const converted = rawNum * rate;
      const decimals = overrideDecimals !== undefined ? overrideDecimals : currencyInfo.fractionDigits;
      const formatted = formatPrice(converted, decimals);

      return `${currencyInfo.symbol}${formatted}`;
    };
  }, [rates, selectedCurrency, currencyInfo]);

  const value = useMemo<CurrencyContextValue>(
    () => ({
      selectedCurrency,
      setSelectedCurrency,
      currencyInfo,
      supportedCurrencies: SUPPORTED_CURRENCIES,
      rates,
      loadingRates,
      convert,
      formatCurrency,
    }),
    [selectedCurrency, currencyInfo, rates, loadingRates, convert, formatCurrency]
  );

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyContextValue {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
}
