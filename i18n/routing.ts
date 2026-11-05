import {defineRouting} from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['en', 'ru', 'fr', 'de', 'tr', 'zh', 'hi', 'ja', 'it', 'pl'],
  defaultLocale: 'en'
});