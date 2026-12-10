// End-to-end test for the Online store page against the running app and real data.
import { expect, test } from '@playwright/test'

test('Shopify cards and booking steps load', async ({ page }) => {
  await page.goto('/ecommerce?start_date=2026-02-01&end_date=2026-02-28')

  // Shopify cards show numbers (Shopify connection works)
  const sessions = page.locator('.card-surface', { hasText: 'Sessions' }).first()
  await expect(sessions).toContainText(/\d/, { timeout: 60_000 })
  await expect(page.getByText('Where people drop out')).toBeVisible({ timeout: 60_000 })
})
