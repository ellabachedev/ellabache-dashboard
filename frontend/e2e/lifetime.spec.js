// End-to-end test for the Lifetime value page against the running app and real data.
import { expect, test } from '@playwright/test'

test('November customers and every section show', async ({ page }) => {
  await page.goto('/lifetime-value?start_date=2026-11-01&end_date=2026-11-30')

  // Customers who bought 1-30 Nov 2026: 24,779 (verified in BigQuery 9 Dec 2026)
  await expect(page.getByText('24,779').first()).toBeVisible({ timeout: 90_000 })
  for (const heading of ['Customers who bought in these dates', 'All customers']) {
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible()
  }
  await expect(page.getByText('Customers by total spend')).toBeVisible()
  await expect(page.getByText(/^Salons only/)).toBeVisible()
})

test('a state filter stays in the address', async ({ page }) => {
  await page.goto('/lifetime-value?start_date=2026-11-01&end_date=2026-11-30&state=NSW')
  await expect(page.getByRole('heading', { name: 'All customers', exact: true })).toBeVisible({ timeout: 90_000 })
  await expect(page).toHaveURL(/state=NSW/)
})
