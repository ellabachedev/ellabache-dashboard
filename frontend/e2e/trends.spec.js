// End-to-end test for the Trends page against the running app and real data.
import { expect, test } from '@playwright/test'

test('salons match the Salons page and every section shows', async ({ page }) => {
  await page.goto('/trends?period=12&channel=salons')

  // Oct 2026 salon customers: 22,925 (verified 8 Dec 2026; the same as the Salons page)
  await expect(page.getByText('22,925').first()).toBeVisible({ timeout: 90_000 })
  for (const heading of ['Month by month', 'Monthly table']) {
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible()
  }
  await expect(page.getByText('New (with email/phone)').first()).toBeVisible()
})

test('the channel switch is kept in the address', async ({ page }) => {
  await page.goto('/trends?period=12')
  await page.getByRole('button', { name: 'Shopify', exact: true }).click()
  await expect(page).toHaveURL(/channel=online/)
  await expect(page.getByText('Shopify, newest month first')).toBeVisible({ timeout: 90_000 })
})
