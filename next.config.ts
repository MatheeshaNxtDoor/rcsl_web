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
                hostname: "images.unsplash.com",
            },
            {
                protocol: "https",
                hostname: "**.unsplash.com",
            },
            {
                protocol: "https",
                hostname: "unsplash.com",
            },
        ],
    },
};

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
