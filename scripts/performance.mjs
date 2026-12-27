import { chromium } from 'playwright'
import { preview } from 'vite'
import { writeFile } from 'node:fs/promises'
import os from 'node:os'
const projects = { baseline: '.runs/base/dist', candidate: 'dist' }
const servers = {}
const samples = []
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const [label, outDir] of Object.entries(projects))
    servers[label] = await preview({ build: { outDir }, preview: { port: 0, host: '127.0.0.1' } })
  for (let run = 1; run <= 3; run++)
    for (const width of [1440, 390])
      for (const label of Object.keys(projects)) {
        const context = await browser.newContext({
          locale: 'de-DE',
          viewport: { width, height: 900 },
          reducedMotion: 'reduce',
        })
        try {
          const page = await context.newPage()
          const cdp = await context.newCDPSession(page)
          await cdp.send('Network.enable')
          await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
          await cdp.send('Network.emulateNetworkConditions', {
            offline: false,
            latency: 40,
            downloadThroughput: 2_500_000,
            uploadThroughput: 1_250_000,
          })
          const start = performance.now()
          await page.goto(servers[label].resolvedUrls.local[0] + '#ziel=reach')
          await page.locator('.locations li').first().waitFor()
          await page.locator('.marker').first().waitFor()
          const readyMs = Math.round(performance.now() - start)
          const resources = await page.evaluate(() => {
            const entries = performance.getEntriesByType('resource')
            return {
              requests: entries.length,
              decodedBytes: entries.reduce((s, e) => s + e.decodedBodySize, 0),
              transferBytes: entries.reduce((s, e) => s + e.transferSize, 0),
            }
          })
          const before = performance.now()
          await page.getByRole('button', { name: 'Hitze', exact: true }).click()
          await page.getByRole('button', { name: 'Hitze', exact: true, pressed: true }).waitFor()
          samples.push({
            label,
            run,
            width,
            readyMs,
            switchMs: Math.round(performance.now() - before),
            ...resources,
          })
        } finally {
          await context.close()
        }
      }
  await writeFile(
    'reports/performance.json',
    JSON.stringify(
      {
        platform: os.platform(),
        release: os.release(),
        cpu: os.cpus()[0].model,
        chrome: browser.version(),
        protocol:
          'Cold cache. Chrome CDP 40 ms latency, 20 Mbps down, 10 Mbps up, native CPU, localhost Vite preview. Start at shared Reach map. Record when first marker and list item appear. Measure Heat press and pressed state after.',
        samples,
      },
      null,
      2,
    ),
  )
} finally {
  await browser.close()
  await Promise.all(Object.values(servers).map((s) => s.close()))
}
