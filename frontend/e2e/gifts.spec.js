// End-to-end test for the Gift products page against the running app and real data.
import { expect, test } from '@playwright/test'

// 8 Nov - 7 Dec 2026: numbers checked in BigQuery against the old Looker page (8 Dec 2026)
const PERIOD = '/gifts?start_date=2026-11-08&end_date=2026-12-07'

test('shows the verified gift numbers and every section', async ({ page }) => {
  await page.goto(PERIOD)

  // 1,215 gift orders; 2,335 Bonus Minis and 1,177 GWPs given (Sydney days)
  await expect(page.getByText('1,215').first()).toBeVisible({ timeout: 60_000 })
  await expect(page.getByText('2,335').first()).toBeVisible()
  await expect(page.getByText('1,177').first()).toBeVisible()

  for (const heading of ['Gift orders', 'Offers', 'Orders per day', 'Gift product performance']) {
    await expect(page.getByRole('heading', { name: heading, exact: true }).first()).toBeVisible()
  }

  // The two GWP offers that BOGOS runs on the same dates are listed separately
  await expect(page.getByText('43778 + 43817')).toBeVisible()
  await expect(page.getByText('43617 + 43879')).toBeVisible()
})

test('the period is kept in the address', async ({ page }) => {
  await page.goto(PERIOD)
  await expect(page.getByText('1,215').first()).toBeVisible({ timeout: 60_000 })
  await expect(page).toHaveURL(/start_date=2026-11-08/)
})

test('the Gift type filter shows one type and is kept in the address', async ({ page }) => {
  await page.goto(PERIOD)
  await expect(page.getByText('1,215').first()).toBeVisible({ timeout: 60_000 })

  await page.getByRole('button', { name: /^Gift type: all$/ }).click()
  await page.getByRole('menuitemcheckbox', { name: 'GWP' }).click()
  await page.keyboard.press('Escape')

  // 682 orders got a GWP (verified 8 Dec 2026); the Bonus Mini card is hidden
  await expect(page).toHaveURL(/gift_type=GWP/)
  await expect(page.getByText('682').first()).toBeVisible({ timeout: 60_000 })
  await expect(page.getByText('Bonus Minis given')).toHaveCount(0)
})
