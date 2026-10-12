import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';

const nextConfig: NextConfig = {
  /* config options here */
  serverExternalPackages: ["playwright-core"],

  outputFileTracingIncludes: {
      "/api/webhook/**": [
          "./node_modules/playwright-core/**",
      ],
  },

};

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
