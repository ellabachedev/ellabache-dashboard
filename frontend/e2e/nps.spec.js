// End-to-end test for the NPS over time page against the running app and real data.
import { expect, test } from '@playwright/test'

test('October 2026 matches Looker and comments show without emails', async ({ page }) => {
  await page.goto('/nps?start_date=2026-10-01&end_date=2026-10-31')

  // Oct 2026: NPS 79 from 28 answers (Looker NPS Over Time, checked 9 Dec 2026)
  const scoreCard = page.locator('.card-surface', { hasText: 'NPS score' }).first()
  await expect(scoreCard).toContainText('79', { timeout: 60_000 })
  await expect(page.getByText('of 28 comments')).toBeVisible()
  await expect(page.getByText('@')).toHaveCount(0) // no email addresses on the page

  await page.getByLabel('Group').getByRole('button', { name: 'Detractors' }).click()
  await expect(page.getByText('of 1 comments')).toBeVisible()
})
