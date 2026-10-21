'use client';

import { usePathname } from "next/navigation";
import { GoogleAnalytics } from "@next/third-parties/google";

/**
 * Google Analytics for the public site. The admin dashboard is
 * excluded so internal usage never reaches the customer-facing
 * GA property.
 */
export default function Analytics({ gaId }: { gaId: string }) {
    const pathname = usePathname();

    if (!gaId) return null;

    // Skips every locale variant: /en/admin, /ru/admin, /en/admin/... etc.
    if (pathname?.split("/").includes("admin")) return null;

    return <GoogleAnalytics gaId={gaId} />;
}
