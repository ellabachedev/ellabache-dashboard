import { chromium } from 'playwright'
const out = process.argv[2]
const browser = await chromium.launch()
for (const theme of ['light', 'dark']) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: theme, deviceScaleFactor: 1 })
  await page.addInitScript((t) => localStorage.setItem('eb-theme', t), theme)
  await page.goto('http://localhost:5173/products?start_date=2026-11-01&end_date=2026-11-30&state=NSW')
  await page.locator('section[aria-label="Filters"]').waitFor({ timeout: 60000 })
  await page.waitForTimeout(3500)
  await page.screenshot({ path: `${out}/filters-${theme}.png`, clip: { x: 0, y: 0, width: 1440, height: 560 } })
  await page.close()
}
await browser.close()
