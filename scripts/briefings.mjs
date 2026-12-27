// Render the production print view with canonical links, serving files from the local build.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
const root = 'https://amirm11248.github.io/stadtquelle-berlin/'
try {
  for (const [locale, name] of [
    ['de-DE', 'pruefblatt'],
    ['en-GB', 'briefing'],
  ]) {
    const page = await browser.newPage({ locale, reducedMotion: 'reduce' })
    await page.route(root + '**', async (route) => {
      const path = route.request().url().slice(root.length)
      await route.fulfill({
        response: await route.fetch({ url: server.resolvedUrls.local[0] + path }),
      })
    })
    await page.goto(root + '#ziel=reach')
    await page.emulateMedia({ media: 'print' })
    await page.locator('.printPlan').waitFor()
    await page.locator('.printMap svg').waitFor()
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.locator('.printPlan tbody tr').count(), 5)
    const pdf = await page.pdf({ preferCSSPageSize: true, tagged: true })
    await writeFile('public/' + name + '.pdf', pdf)
    await page.unrouteAll({behavior:'wait'})
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
