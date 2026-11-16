// lib/hq/get-purchase-order.ts

import "server-only";
import { chromium } from 'playwright-core';

export async function getPurchaseOrder(
    reservationId: number
): Promise<string> {
    const username = process.env.HQ_USERNAME;
    const password = process.env.HQ_PASSWORD;
    const browserlessToken = process.env.BROWSERLESS_TOKEN;

    const noPurchaseOrder = 'no-purchase'

    if (!username || !password || !browserlessToken) {
        throw new Error("Missing HQ credentials or Browserless token");
    }

    const browser = await chromium.connectOverCDP(
        `wss://production-sfo.browserless.io?token=${encodeURIComponent(
            browserlessToken
        )}`
    );

    try {
        const context = await browser.newContext();
        const page = await context.newPage();

        await page.goto("https://rcsl.hqrentals.asia/login", {
            waitUntil: "domcontentloaded",
        });

        await page.fill('input[name="username"]', username);
        await page.fill('input[name="password"]', password);
        await page.click('button[type="submit"]');

        await page.waitForTimeout(5000);

        if (page.url().includes("/login")) {
            throw new Error("HQ login failed");
        }

        await page.goto(
            `https://rcsl.hqrentals.asia/car-rental/reservations/step5?id=${encodeURIComponent(
                reservationId
            )}`,
            {
                waitUntil: "domcontentloaded",
            }
        );

        const purchaseOrder = await page
            .locator('input[name="tour_operator_purchase_order"]')
            .inputValue();

        if (!purchaseOrder) {
            return noPurchaseOrder
        }

        return purchaseOrder;
    } finally {
        await browser.close();
    }
}
