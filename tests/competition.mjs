import { chromium } from 'playwright'
import { preview } from 'vite'
import { AxeBuilder } from '@axe-core/playwright'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
const root = server.resolvedUrls.local[0],
  problems = []
const catalogue = JSON.parse(readFileSync('dist/data/budgets.json')).plans
const widths = [320, 360, 390, 768, 1024, 1440]
try {
  for (const width of widths) {
    const en = [320, 768, 1024].includes(width)
    const context = await browser.newContext({
      locale: en ? 'en-GB' : 'de-DE',
      colorScheme: [320, 390, 1024].includes(width) ? 'dark' : 'light',
      viewport: { width, height: width < 500 ? 810 : 930 },
      reducedMotion: 'reduce',
    })
    const p = await context.newPage()
    p.setDefaultTimeout(9000)
    p.on('pageerror', (err) => problems.push(err.message))
    p.on('request', (req) => {
      if (/^http/.test(req.url()) && !req.url().startsWith(root)) problems.push(req.url())
    })
    p.on('response', (res) => {
      if (res.status() >= 400) problems.push(res.url())
    })
    async function check(name, shot = false) {
      await p.evaluate(() => document.fonts.ready)
      const overflow = await p
        .locator('body,aside,.comparison,.goals')
        .evaluateAll((nodes) =>
          nodes
            .filter((n) => n.scrollWidth > n.clientWidth + 2)
            .map((n) => n.className || n.tagName),
        )
      if (overflow.length) problems.push([width, name, overflow])
      if (shot) {
        await p.waitForLoadState('networkidle')
        // MapLibre can still be painting raster tiles after the last JSON response.
        let frame = await p.screenshot()
        if (name !== 'home') {
          let matches = 0
          for (let attempt = 0; attempt < 12 && matches < 3; attempt++) {
            await p.waitForTimeout(400)
            const next = await p.screenshot()
            matches = frame.equals(next) ? matches + 1 : 0
            frame = next
          }
          assert.equal(matches, 3, name + ' map did not settle at ' + width)
        }
        writeFileSync('submission/screenshots/' + name + '-' + width + '.png', frame)
      }
      const { violations } = await new AxeBuilder({ page: p }).analyze()
      for (const v of violations) {
        const info = [
          width,
          name,
          v.impact,
          v.id,
          v.nodes.slice(0, 3).map((n) => [n.target, n.html, n.failureSummary]),
        ]
        console.log(JSON.stringify(info))
        if (['critical', 'serious'].includes(v.impact)) problems.push(info)
      }
    }
    const desktop = width === 1440
    await p.goto(root)
    await p.locator('.welcome').waitFor()
    await check('home', desktop)
    await p.locator('header nav button').nth(1).click()
    await p.locator('.metrics').waitFor()
    await p.locator('.marker').first().waitFor()
    await check('map', desktop || width === 390)
    const k = p.locator('.budget select')
    for (const n of [1, 3, 10, 20, 5]) {
      await k.selectOption(String(n))
      for (const [index, goal] of ['equity', 'robust'].entries()) {
        await p.locator('.policy button').nth(index).click()
        const plan = catalogue[n].Berlin[goal]
        assert.equal(await p.locator('.locations li').count(), plan.ids.length)
        assert.equal(await p.locator('.metricValue strong').first().textContent(), '+' + plan.total)
        assert.equal(await p.locator('.marker').count(), plan.ids.length)
        assert.equal(await p.locator('.printPlan tbody tr').count(), plan.ids.length)
      }
      if (n === 20) {
        await p.reload()
        await p.locator('.metrics').waitFor()
        assert.equal(await k.inputValue(), '20')
        if (desktop) await p.locator('.printMap svg').waitFor({state:'attached'});if(desktop)await p.pdf({ path: '.runs/20.pdf', preferCSSPageSize: true })
        await check('twenty', width === 390)
      }
    }
    await p.locator('.metrics').press('Enter')
    await p.locator('.tableWrap').waitFor()
    await check('metrics')
    await p.keyboard.press('Escape')
    await p.locator('.location').first().click()
    await p.locator('details.proof summary').click()
    await check('site', desktop)
    await p.locator('header nav button').nth(2).click()
    await p.locator('.choice label select').last().selectOption('equity')
    await p.locator('.choice label select').first().selectOption('reach')
    await check('compare', desktop)
    await p.locator('.compareK').last().selectOption('20')
    await p.locator('.comparison button').click()
    await p.reload()
    await p.locator('.comparison').waitFor()
    assert.equal(await p.locator('.compareK').first().inputValue(), '20')
    await p.locator('header nav button').last().press('Enter')
    await p.getByRole('dialog').waitFor()
    await check('methods', desktop)
    await p.keyboard.press('Escape')
    await p.goto(root + '#ansicht=edit&k=20')
    await p.locator('.add').first().waitFor()
    await check('editor', width === 390)
    await p.locator('.add').first().click()
    await p.locator('.add').first().click()
    p.once('dialog', (dialog) => dialog.dismiss())
    await k.selectOption('1')
    assert.equal(await p.locator('.locations li').count(), 2)
    p.once('dialog', (dialog) => dialog.accept())
    await k.selectOption('1')
    assert.equal(await p.locator('.locations li').count(), 1)
    assert.equal((await context.cookies()).length, 0)
    await p.goto(root + '#k=-8&ziel=__proto__&orte=bad')
    await p.locator('.notice').waitFor()
    assert.equal(await k.inputValue(), '5')
    await context.close()
    console.log('checked', width)
  }
  const failed = await browser.newPage()
  await failed.route('**/budgets.json', (r) => r.abort())
  await failed.goto(root)
  await failed.locator('.error').waitFor({ timeout: 5000 })
  assert.deepEqual(problems, [])
} finally {
  await browser.close()
  await server.close()
}
