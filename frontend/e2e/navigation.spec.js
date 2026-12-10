// Page switching: a new page opens at the top; on phones the menu slides in from the left.
import { expect, test } from '@playwright/test'

test('a new page opens at the top', async ({ page }) => {
  await page.goto('/nps')
  await expect(page.getByText('What customers said')).toBeVisible({ timeout: 60_000 })
  await page.mouse.wheel(0, 1500)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300)

  await page.getByRole('link', { name: 'Monthly customers' }).first().click()
  await expect(page).toHaveURL(/\/trends/)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
})

test('phone menu opens from the left and goes to a page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/products')
  await page.getByRole('button', { name: 'Open menu' }).click()
  const menu = page.getByRole('dialog', { name: 'Menu' })
  await expect(menu.getByRole('link', { name: 'Satisfaction (NPS)' })).toBeVisible()
  // Wait for the slide-in to finish before a review screenshot
  if (process.env.SHOTS) await page.waitForTimeout(600)
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/drawer-390.png` })

  await menu.getByRole('link', { name: 'Satisfaction (NPS)' }).click()
  await expect(page).toHaveURL(/\/nps/)
  await expect(menu).toHaveCount(0)

  // Escape closes it too
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Menu' })).toHaveCount(0)
})
