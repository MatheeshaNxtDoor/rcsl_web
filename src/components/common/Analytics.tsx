'use client';

import { usePathname } from "next/navigation";
import { GoogleAnalytics, GoogleTagManager } from "@next/third-parties/google";

/**
 * Google Analytics for the public site. The admin dashboard is
 * excluded so internal usage never reaches the customer-facing
 * GA property.
 */


interface AnalyticsProps {
    gaId?: string;
    gtmId?: string;
    gtm?: boolean | string;
}

export default function GoogleAnalyticsModule({ gaId, gtmId, gtm }: AnalyticsProps) {
    const pathname = usePathname();

    // Skips every locale variant: /en/admin, /ru/admin, /en/admin/... etc.
    if (pathname?.split("/").includes("admin")) return null;

    const isGtm = gtm === true || gtm === "true";

    if (isGtm && gtmId) {
        return <GoogleTagManager gtmId={gtmId} />;
    }

    if (!isGtm && gaId) {
        return <GoogleAnalytics gaId={gaId} />;
    }

    return null;
}
