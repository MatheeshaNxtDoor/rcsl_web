import { CURRENCIES_BY_CODE } from '@/lib/currency';

// Countries that should default to French
const FR_COUNTRIES = new Set([
  'FR', // France
  'BE', // Belgium
  'CH', // Switzerland
  'MC', // Monaco
  'LU', // Luxembourg
  'SN', // Senegal
  'CI', // Côte d'Ivoire
  'MG', // Madagascar
  'CM', // Cameroon
  'MA', // Morocco
  'DZ', // Algeria
  'TN', // Tunisia
  'CD', // DR Congo
  'CG', // Republic of the Congo
  'GA', // Gabon
  'ML', // Mali
  'GN', // Guinea
  'BJ', // Benin
  'TG', // Togo
  'NE', // Niger
  'BF', // Burkina Faso
  'HT', // Haiti
]);

// Countries that should default to Russian
const RU_COUNTRIES = new Set([
  'RU', // Russia
  'BY', // Belarus
  'KZ', // Kazakhstan
  'KG', // Kyrgyzstan
  'UZ', // Uzbekistan
  'TJ', // Tajikistan
  'AM', // Armenia
  'AZ', // Azerbaijan
  'MD', // Moldova
  'GE', // Georgia
]);

// Countries using the Euro
const EUR_COUNTRIES = new Set([
  'FR', 'DE', 'IT', 'ES', 'NL', 'BE', 'AT', 'IE', 'FI', 'PT',
  'GR', 'LU', 'CY', 'MT', 'SK', 'SI', 'EE', 'LV', 'LT', 'MC',
  'ME', 'XK', 'AD', 'SM', 'VA'
]);

/**
 * Returns the best-matching supported locale ('en' | 'fr' | 'ru') for a given country code.
 */
export function getLocaleFromCountry(countryCode?: string | null): 'en' | 'fr' | 'ru' {
  if (!countryCode) return 'en';
  const code = countryCode.trim().toUpperCase();

  if (FR_COUNTRIES.has(code)) return 'fr';
  if (RU_COUNTRIES.has(code)) return 'ru';
  return 'en';
}

/**
 * Returns the best-matching supported currency code (e.g. 'EUR', 'GBP', 'USD') for a given country code.
 */
export function getCurrencyFromCountry(countryCode?: string | null): string {
  if (!countryCode) return 'USD';
  const code = countryCode.trim().toUpperCase();

  let currency = 'USD';

  if (EUR_COUNTRIES.has(code)) {
    currency = 'EUR';
  } else {
    switch (code) {
      case 'GB':
      case 'IM':
      case 'GG':
      case 'JE':
        currency = 'GBP';
        break;
      case 'RU':
      case 'BY':
      case 'KZ':
        currency = 'RUB';
        break;
      case 'AU':
        currency = 'AUD';
        break;
      case 'NZ':
        currency = 'NZD';
        break;
      case 'CA':
        currency = 'CAD';
        break;
      case 'JP':
        currency = 'JPY';
        break;
      case 'CN':
        currency = 'CNY';
        break;
      case 'SG':
        currency = 'SGD';
        break;
      case 'AE':
        currency = 'AED';
        break;
      case 'IN':
        currency = 'INR';
        break;
      default:
        currency = 'USD';
    }
  }

  // Ensure the currency is supported
  return CURRENCIES_BY_CODE.has(currency) ? currency : 'USD';
}
