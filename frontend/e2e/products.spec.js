// End-to-end test for page 1 (Customer Sales – Products) against the running app and real data.
import { expect, test } from '@playwright/test'

// October 2026 is a closed month with numbers verified in BigQuery (docs/metrics.md).
// The page's own address ("/" redirects to /products without the dates).
const OCTOBER = '/products?start_date=2026-10-01&end_date=2026-10-31'

test('shows verified October numbers and every section', async ({ page }) => {
  await page.goto(OCTOBER)

  // Hero block: Total sales $2.98M (verified $2,982,098.37).
  await expect(page.getByText('$2.98M').first()).toBeVisible()

  // Every section renders.
  for (const heading of ['Total sales', 'Product sales', 'Sales by channel', 'Product sales breakdown', 'Product performance']) {
    await expect(page.getByRole('heading', { name: heading, exact: true }).first()).toBeVisible()
  }

  // Salons vs Shopify panels (verified 4 Dec 2026): Shopify product sales $313,519.82,
  // Shopify gift cards $50,900.
  await expect(page.getByText('$313.52K').first()).toBeVisible()
  await expect(page.getByText('$50.90K').first()).toBeVisible()
})

test('a filter chip filters the page and is saved in the address', async ({ page }) => {
  await page.goto(OCTOBER)
  await expect(page.getByText('$2.98M').first()).toBeVisible()

  await page.getByRole('button', { name: /^State: all$/ }).click()
  await page.getByRole('menuitemcheckbox', { name: 'NSW' }).click()
  await page.keyboard.press('Escape')

  await expect(page).toHaveURL(/state=NSW/)
  await expect(page.getByRole('button', { name: /^State: NSW$/ })).toBeVisible()
  // Total sales changes once filtered to NSW only.
  await expect(page.getByText('$2.98M')).toHaveCount(0, { timeout: 60_000 })
})

test('the product table can be searched and sorted', async ({ page }) => {
  await page.goto(OCTOBER)
  await expect(page.getByText(/ items$/).first()).toBeVisible()

  await page.getByPlaceholder('Search products…').fill('eye cream')
  await expect(page.getByRole('cell', { name: 'Special Eye Cream', exact: true })).toBeVisible()
  await expect(page.getByRole('cell', { name: 'Gift Certificate', exact: true })).toHaveCount(0)

  await page.getByRole('button', { name: 'Units sold' }).click()
  await expect(page.getByRole('columnheader', { name: 'Units sold' })).toHaveAttribute('aria-sort', 'descending')
})

test('the theme switch toggles dark mode', async ({ page }) => {
  await page.goto(OCTOBER)
  const html = page.locator('html')
  const before = await html.getAttribute('data-theme')
  await page.getByRole('button', { name: /Switch to (dark|light) mode/ }).click()
  await expect(html).not.toHaveAttribute('data-theme', before)
})

test('the date picker picks a from-to range in one calendar', async ({ page }) => {
  await page.goto(OCTOBER)
  await page.getByRole('button', { name: /^Date range:/ }).click()
  // The calendar opens on Sep–Oct (the end date's month on the right)
  await page.getByRole('button', { name: 'Monday 5 October 2026', exact: true }).click()
  await page.getByRole('button', { name: 'Sunday 18 October 2026', exact: true }).click()
  await page.getByRole('button', { name: 'Apply' }).click()
  await expect(page).toHaveURL(/start_date=2026-10-05&end_date=2026-10-18/)
  await expect(page.getByRole('button', { name: /^Date range:/ })).toHaveText(/5–18 Oct 2026/)
})
