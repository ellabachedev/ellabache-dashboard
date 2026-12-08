import { chromium } from '@playwright/test'
const out = process.argv[2]
const browser = await chromium.launch()
for (const w of [1440, 390]) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } })
  await page.goto('http://localhost:5173/products?start_date=2026-12-01&end_date=2026-12-04')
  await page.getByRole('button', { name: /^Date range:/ }).click()
  await page.waitForTimeout(600)
  const box = await page.getByRole('dialog').boundingBox()
  console.log(w, Math.round(box.width), 'x', Math.round(box.height))
  await page.screenshot({ path: `${out}/small-${w}.png`, clip: box })
}
await browser.close()
