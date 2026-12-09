// End-to-end test for the Ecommerce channels page against the running app and real data.
import { expect, test } from '@playwright/test'

test('February 2026 ad spend matches Looker and the Shopify cards load', async ({ page }) => {
  await page.goto('/ecommerce?start_date=2026-02-01&end_date=2026-02-28')

  // Feb 2026: Google Ads $11,154.71 and Meta Ads $13,933.65 (Looker Channel Costs, 9 Dec 2026)
  const google = page.locator('.card-surface', { hasText: 'Google Ads' }).first()
  await expect(google).toContainText('$11.15K', { timeout: 60_000 })
  const meta = page.locator('.card-surface', { hasText: 'Meta Ads' }).first()
  await expect(meta).toContainText('$13.93K')

  // Shopify cards show numbers (Shopify connection works)
  const sessions = page.locator('.card-surface', { hasText: 'Sessions' }).first()
  await expect(sessions).toContainText(/\d/, { timeout: 60_000 })
})
