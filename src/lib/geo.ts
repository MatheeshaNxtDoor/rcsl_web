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

// Countries that should default to German
const DE_COUNTRIES = new Set([
  'DE', // Germany
  'AT', // Austria
  'LI', // Liechtenstein
]);

// Countries that should default to Turkish
const TR_COUNTRIES = new Set([
  'TR', // Turkey
  'CY', // Cyprus
]);

// Countries that should default to Chinese
const ZH_COUNTRIES = new Set([
  'CN', // China
  'HK', // Hong Kong
  'TW', // Taiwan
  'MO', // Macao
]);

// Countries that should default to Hindi
const HI_COUNTRIES = new Set([
  'IN', // India
]);

// Countries that should default to Japanese
const JA_COUNTRIES = new Set([
  'JP', // Japan
]);

// Countries that should default to Italian
const IT_COUNTRIES = new Set([
  'IT', // Italy
  'SM', // San Marino
  'VA', // Vatican City
]);

// Countries that should default to Polish
const PL_COUNTRIES = new Set([
  'PL', // Poland
]);

// European countries defaulting to EUR (Eurozone, Switzerland, Nordics, and non-Euro European countries)
const EUR_COUNTRIES = new Set([
  // Eurozone
  'AT', 'BE', 'CY', 'EE', 'FI', 'FR', 'DE', 'GR', 'HR', 'IE',
  'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PT', 'SK', 'SI', 'ES',
  // Microstates & unilateral Euro users
  'AD', 'MC', 'ME', 'SM', 'VA', 'XK',
  // Switzerland & EFTA
  'CH', 'LI', 'NO', 'IS',
  // Non-Euro EU members
  'BG', 'CZ', 'DK', 'HU', 'PL', 'RO', 'SE',
  // Balkans & Eastern Europe
  'AL', 'BA', 'MD', 'MK', 'RS', 'UA',
  // European territories
  'AX', 'FO', 'GI', 'GL', 'SJ',
]);

/**
 * Returns the best-matching supported locale for a given country code.
 */
export function getLocaleFromCountry(
  countryCode?: string | null
): 'en' | 'fr' | 'ru' | 'de' | 'tr' | 'zh' | 'hi' | 'ja' | 'it' | 'pl' {
  if (!countryCode) return 'en';
  const code = countryCode.trim().toUpperCase();

  if (DE_COUNTRIES.has(code)) return 'de';
  if (TR_COUNTRIES.has(code)) return 'tr';
  if (FR_COUNTRIES.has(code)) return 'fr';
  if (RU_COUNTRIES.has(code)) return 'ru';
  if (ZH_COUNTRIES.has(code)) return 'zh';
  if (HI_COUNTRIES.has(code)) return 'hi';
  if (JA_COUNTRIES.has(code)) return 'ja';
  if (IT_COUNTRIES.has(code)) return 'it';
  if (PL_COUNTRIES.has(code)) return 'pl';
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
