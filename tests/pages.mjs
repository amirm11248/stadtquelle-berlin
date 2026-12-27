import { chromium } from 'playwright'
import { preview } from 'vite'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const server = await preview({
  base: '/stadtquelle-berlin/',
  preview: { host: '127.0.0.1', port: 0 },
})
const root = server.resolvedUrls.local[0]
assert(root.endsWith('/stadtquelle-berlin/'))
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const [locale, file] of [
    ['de-DE', 'plaene.html'],
    ['en-GB', 'plans.html'],
  ]) {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      locale,
      viewport: { width: 320, height: 800 },
    })
    const p = await context.newPage()
    await p.goto(root)
    await p.locator('noscript a[href="./' + file + '"]').click()
    assert.equal(p.url(), root + file)
    assert.equal(await p.locator('tbody tr').count(), 390)
    await p.locator('nav a').last().click()
    assert(new URL(p.url()).hash.startsWith('#d'))
    assert(await p.locator('tbody a').first().getAttribute('href'))
    await context.close()
    console.log('No JS', locale, file, '390 rows and district anchors')
  }
  const context = await browser.newContext({ locale: 'de-DE', reducedMotion: 'reduce' })
  const p = await context.newPage()
  const outside = []
  await context.route('**/*', (r) => {
    if (r.request().url().startsWith(root)) return r.continue()
    outside.push(r.request().url())
    return r.abort()
  })
  await p.goto(root + '#k=20&ziel=equity')
  await p.locator('.locations li').first().waitFor()
  const skip = p.locator('.skip')
  await p.keyboard.press('Tab')
  assert(await skip.evaluate((el) => document.activeElement === el))
  await p.keyboard.press('Enter')
  await p.waitForFunction(() => document.activeElement.id === 'planung')
  const methods = p.getByRole('button', { name: 'Daten', exact: true })
  await methods.press('Enter')
  await p.getByRole('dialog').waitFor()
  for (let n = 0; n < 12; n++) {
    await p.keyboard.press('Tab')
    assert(await p.getByRole('dialog').evaluate((el) => el.contains(document.activeElement)))
  }
  await p.keyboard.press('Escape')
  assert(await methods.evaluate((el) => el === document.activeElement))
  const [download] = await Promise.all([
    p.waitForEvent('download'),
    p.getByRole('button', { name: 'Prüfliste als CSV herunterladen' }).press('Enter'),
  ])
  const csv = await readFile(await download.path(), 'utf8')
  assert(csv.includes('"K";"20"'))
  assert.equal((csv.match(/"C0\//g) || []).length, 20)
  await p.addStyleTag({ content: 'html { zoom: 2 }' })
  assert(await p.getByLabel('Anzahl neuer Brunnen').isVisible())
  assert.equal(
    await p.evaluate(() => document.body.scrollWidth > document.body.clientWidth + 1),
    false,
  )
  assert.deepEqual(outside, [])
  assert.equal((await context.cookies()).length, 0)
  console.log('Subpath online UI with outside requests blocked, focus, 20-site CSV and zoom')
} finally {
  await browser.close()
  await server.close()
}
