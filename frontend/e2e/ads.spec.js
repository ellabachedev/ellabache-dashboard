// End-to-end test for the Ads page against the running app and real data.
import { expect, test } from '@playwright/test'

test('February 2026 ad spend matches Looker', async ({ page }) => {
  await page.goto('/ads?start_date=2026-02-01&end_date=2026-02-28')

  // Feb 2026: Google Ads $11,154.71 and Meta Ads $13,933.65 (Looker Channel Costs, 9 Dec 2026),
  // shown in the tiles inside the All ad spend block
  const main = page.locator('main')
  await expect(main).toContainText('$11.15K', { timeout: 60_000 })
  await expect(main).toContainText('$13.93K')
})

test('the sidebar submenu shows one part of the page at a time and keeps it in the address', async ({ page }) => {
  await page.goto('/ads?start_date=2026-11-01&end_date=2026-11-30')
  const menu = page.getByRole('navigation', { name: 'Pages' })

  await menu.getByRole('link', { name: 'Campaigns' }).click()
  await expect(page).toHaveURL(/tab=campaigns/)
  await expect(page).toHaveURL(/start_date=2026-11-01/)
  await expect(page.getByText('All campaigns')).toBeVisible({ timeout: 60_000 })
  await expect(page.getByText('Return on ad spend')).toHaveCount(0)

  await menu.getByRole('link', { name: 'Search' }).click()
  await expect(page.getByRole('heading', { name: 'Brand vs non-brand search' })).toBeVisible()

  // Clicking "Ad performance" on its own page closes the submenu, and a second click opens it again.
  const pageRow = menu.getByRole('link', { name: 'Ad performance' })
  await pageRow.click()
  await expect(menu.getByRole('link', { name: 'Campaigns' })).toHaveCount(0)
  await expect(page).toHaveURL(/tab=search/)
  await pageRow.click()
  await expect(menu.getByRole('link', { name: 'Campaigns' })).toBeVisible()
})
