// End-to-end test for the Trends page against the running app and real data.
import { expect, test } from '@playwright/test'

const OCTOBER = 'start_date=2026-10-01&end_date=2026-10-31'

test('salons match the Salons page and every section shows', async ({ page }) => {
  await page.goto(`/trends?${OCTOBER}&channel=salons`)

  // Oct 2026 salon customers: 22,925 (verified 8 Dec 2026; the same as the Salons page)
  await expect(page.getByText('22,925').first()).toBeVisible({ timeout: 90_000 })
  for (const heading of ['Month by month', 'Monthly table']) {
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible()
  }
  await expect(page.getByText('New customers (with email/phone)').first()).toBeVisible()
})

test('the data source filter and channel switch stay in the address', async ({ page }) => {
  await page.goto(`/trends?${OCTOBER}&channel=salons&data_source=Shortcuts%20Enterprise`)
  // Shortcuts Enterprise alone, Oct 2026: 19,865 (= the old Looker table, verified 9 Dec 2026)
  await expect(page.getByText('19,865').first()).toBeVisible({ timeout: 90_000 })

  await page.getByRole('button', { name: 'Shopify', exact: true }).click()
  await expect(page).toHaveURL(/channel=online/)
  await expect(page).toHaveURL(/data_source=Shortcuts/)
  await expect(page).toHaveURL(/start_date=2026-10-01/)
})
