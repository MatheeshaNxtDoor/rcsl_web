export interface CurrencyInfo {
  code: string;
  name: string;
  symbol: string;
  fractionDigits: number;
}

export const SUPPORTED_CURRENCIES: CurrencyInfo[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$', fractionDigits: 2 },
  { code: 'EUR', name: 'Euro', symbol: '€', fractionDigits: 2 },
  { code: 'GBP', name: 'British Pound', symbol: '£', fractionDigits: 2 },
  { code: 'RUB', name: 'Russian Ruble', symbol: '₽', fractionDigits: 2 },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥', fractionDigits: 2 },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', fractionDigits: 0 },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', fractionDigits: 2 },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', fractionDigits: 2 },
  { code: 'NZD', name: 'New Zealand Dollar', symbol: 'NZ$', fractionDigits: 2 },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'CA$', fractionDigits: 2 },
  { code: 'AED', name: 'UAE Dirham', symbol: 'AED', fractionDigits: 2 },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', fractionDigits: 2 },
];

export const FALLBACK_RATES: Record<string, number> = {
  USD: 1,
  EUR: 0.89,
  GBP: 0.75,
  RUB: 81.5,
  CNY: 6.69,
  JPY: 156.9,
  SGD: 1.28,
  AUD: 1.43,
  NZD: 1.76,
  CAD: 1.40,
  AED: 3.67,
  INR: 94.9,
};

export const CURRENCIES_BY_CODE = new Map<string, CurrencyInfo>(
  SUPPORTED_CURRENCIES.map((c) => [c.code, c])
);
