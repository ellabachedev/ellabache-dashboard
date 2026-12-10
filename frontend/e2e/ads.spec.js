// End-to-end test for the Ads page against the running app and real data.
import { expect, test } from '@playwright/test'

test('February 2026 ad spend matches Looker', async ({ page }) => {
  await page.goto('/ads?start_date=2026-02-01&end_date=2026-02-28')

  // Feb 2026: Google Ads $11,154.71 and Meta Ads $13,933.65 (Looker Channel Costs, 9 Dec 2026),
  // shown in the tiles inside the Total ad spend block
  const main = page.locator('main')
  await expect(main).toContainText('$11.15K', { timeout: 60_000 })
  await expect(main).toContainText('$13.93K')
})
