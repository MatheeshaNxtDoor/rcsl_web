import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
    serverExternalPackages: ["playwright-core"],

    outputFileTracingIncludes: {
        "/api/webhook/**": [
            "./node_modules/playwright-core/browsers.json",
            "./node_modules/playwright-core/**",
        ],
    },

    images: {
        remotePatterns: [
            {
                protocol: "https",
                hostname: "**",
                pathname: "/**",
            },
            {
                protocol: "http",
                hostname: "**",
                pathname: "/**",
            },
        ],
    },
};

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
