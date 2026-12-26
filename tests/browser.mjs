import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { preview } from 'vite'
import { chromium } from 'playwright'
import { AxeBuilder } from '@axe-core/playwright'

const plans = JSON.parse(readFileSync('dist/data/plans.json', 'utf8'))
const { sites } = JSON.parse(readFileSync('dist/data/places.json', 'utf8'))
const names = {
  reach: 'Reichweite',
  balance: 'Kompromiss',
  heat: 'Hitze',
  homes: 'Wohnen',
}
const englishNames = {
  reach: 'Reach',
  balance: 'Balance',
  heat: 'Heat',
  homes: 'Residents',
}
const approx = (n, en = false) =>
  (n < 100 ? n : Math.round(n / 100) * 100).toLocaleString(en ? 'en-GB' : 'de-DE')
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' })
const server = await preview({
  preview: { host: '127.0.0.1', port: 0, open: false },
})
const url = server.resolvedUrls.local[0]
const failures = []
let browser
async function open(options = {}) {
  const context = await browser.newContext({
    locale: 'de-DE',
    viewport: { width: 1440, height: 900 },
    ...options,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  page.on('pageerror', (err) => failures.push(err.message))
  page.on('request', (req) => {
    const uri = new URL(req.url())
    if (['http:', 'https:'].includes(uri.protocol) && uri.origin !== new URL(url).origin)
      failures.push(uri.href)
  })
  await page.goto(url)
  if (options.javaScriptEnabled !== false) {
    await button(page, options.locale === 'en-GB' ? 'Open map' : 'Karte öffnen').click()
  }
  return page
}
async function checkAccessibility(page) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  assert.deepEqual(
    violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    [],
  )
}
async function compareAll(page, en = false) {
  const labels = en ? englishNames : names
  await page.locator('.metrics').waitFor()
  for (const [region, goals] of Object.entries(plans)) {
    await page.getByLabel(en ? 'Choose area' : 'Gebiet wählen').selectOption({ value: region })
    for (const [goal, { total, warm, residents }] of Object.entries(goals)) {
      await button(page, labels[goal]).click()
      await page.getByRole('button', { name: labels[goal], exact: true, pressed: true }).waitFor()
      const numbers = await page
        .locator('.metricValue')
        .evaluateAll((all) => all.map((v) => v.querySelector('.sr-only,strong').textContent))
      const h = approx(residents, en),
        t = '+' + total,
        w = '' + warm
      assert.deepEqual(
        numbers,
        goal === 'homes' ? [h, t, w] : goal === 'heat' ? ['+' + warm, t, h] : [t, w, h],
        region + ' ' + goal,
      )
      assert.equal(await page.locator('.locations li').count(), 5)
      const overflow = await page
        .locator('aside,.metricValues,.goals')
        .evaluateAll((els) => els.some((e) => e.scrollWidth - e.clientWidth > 1))
      assert.equal(overflow, false, region + ' ' + goal)
    }
  }
  console.log('Alle 52 Vorschläge geprüft bei', page.viewportSize().width, 'px', en ? 'EN' : 'DE')
  await page.context().close()
}
async function preferences() {
  const page = await open({
    locale: 'en-GB',
    colorScheme: 'dark',
    viewport: { width: 390, height: 844 },
  })
  const click = (name) => button(page, name).click()
  const expectUI = async (lang, dark) => {
    await page.locator('html[lang="' + lang + '"]' + (dark ? '.dark' : ':not(.dark)')).waitFor()
    await button(page, lang === 'en' ? 'Appearance' : 'Darstellung').waitFor()
  }
  await expectUI('en', true)
  await page.locator('.marker').first().waitFor()
  await checkAccessibility(page)
  await click('Residents')
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    click('Download checklist as CSV'),
  ])
  const csv = readFileSync(await file.path(), 'utf8')
  assert.ok(
    csv.includes('"Additional residents served","22495"') && csv.includes('"Goal","Residents"'),
  )
  const plan = page.url()
  await click('DE – Deutsch')
  await click('Darstellung')
  await click('Hell')
  await page.reload()
  await expectUI('de', false)
  assert.equal(page.url(), plan)
  await page.getByRole('button', { name: 'Wohnen', pressed: true }).waitFor()
  await click('Sprache')
  await click('Wie auf dem Gerät')
  await expectUI('en', false)
  await click('Appearance')
  await click('Use device setting')
  await expectUI('en', true)
  await page.emulateMedia({ colorScheme: 'light' })
  await expectUI('en', false)
  assert.equal(page.url(), plan)
  await page.context().close()
  console.log('Sprache, Darstellung, gespeicherte Auswahl und englische CSV geprüft.')
}
async function numericalChecks() {
  const page = await open()
  await page.locator('.metrics').waitFor()
  await page.goto(url + '#ansicht=example&weg=27')
  await page
    .locator('aside')
    .getByText(/rund 29 Meter länger/)
    .waitFor()
  await page.goto(url + '#ansicht=edit&orte=4,38&regel=homes&ort=4')
  await page
    .locator('aside')
    .getByText(/306 Menschen ist auch/)
    .waitFor()
  await page.goto(url + '#ansicht=edit&orte=45&ort=45')
  await page.locator('aside').getByText('< 1 m', { exact: true }).waitFor()
  await page.context().close()
  console.log('Umweg, überlappende Wohnzellen und kurze Wege geprüft.')
}
async function workflows() {
  const page = await open()
  const click = (label) => button(page, label).first().click()
  await page.locator('.marker').first().waitFor()
  await checkAccessibility(page)
  await button(page, 'Wohnen').press('Enter')
  await page.locator('.location').filter({ hasText: 'Boxhagener Platz' }).click()
  await click('Vorschlag bearbeiten')
  await page.locator('.location').filter({ hasText: 'Boxhagener Platz' }).click()
  assert.match(await page.locator('summary').last().innerText(), /0 Alternativen · Wohnen/)
  await click('Meine Auswahl')
  await page.locator('.metrics').click()
  const table = page.locator('.tableWrap')
  await table.waitFor()
  assert.match(await table.innerText(), /11\.269.*20\.295.*22\.495.*25\.369.*36\.132/)
  await page.keyboard.press('Escape')
  const [download] = await Promise.all([page.waitForEvent('download'), click(/CSV herunterladen/)])
  const csv = readFileSync(await download.path(), 'utf8')
  assert.ok(csv.includes('"Zusätzlich in Reichweite";"22495"'))
  assert.ok(csv.includes('"Ziel";"Wohnen"'))
  for (const id of plans.Berlin.homes.ids) {
    const { key, tap } = sites[id]
    assert.ok(
      csv.includes(
        [key, tap[1], tap[0]].map((v) => '"' + String(v).replace('.', ',') + '"').join(';'),
      ),
    )
  }
  await click('Vergleichen')
  await click('Teilen')
  await page.emulateMedia({ media: 'print' })
  assert.equal(await page.locator('.printPlan tbody tr').count(), 5)
  assert.equal(await page.locator('.printPlan').isVisible(), true)
  assert.equal(await page.locator('.panel').isVisible(), false)
  await page.emulateMedia({ media: 'screen' })
  const link = await page.locator('input.url').inputValue()
  assert.match(link, /regel=homes.*orte=.*von=own.*zu=homes.*blick=/)
  await page.goto('about:blank')
  await page.goto(link)
  await page.locator('.comparison').waitFor()
  assert.equal(new URL(page.url()).hash, new URL(link).hash)
  assert.equal(await page.getByLabel('Ausgangsplan').inputValue(), 'own')
  assert.equal(await page.getByLabel('Vergleichsplan').inputValue(), 'homes')
  await page.getByLabel('Gebiet wählen').selectOption('Pankow')
  await click('Abbrechen')
  assert.equal(await page.getByLabel('Gebiet wählen').inputValue(), 'Berlin')
  await page.context().close()
  console.log('Tastatur, Wohnziel, CSV mit Koordinaten und geteilter Vergleich geprüft.')
}
async function mobile() {
  const page = await open({
    viewport: { width: 360, height: 760 },
    isMobile: true,
    hasTouch: true,
  })
  await button(page, 'Eigene Standorte wählen').tap()
  await page.locator('.splitBar button').last().tap()
  await page.getByRole('searchbox').fill('fritz schloss park')
  assert.equal(await page.locator('.add').count(), 4)
  for (let i = 0; i < 5; i++) await page.locator('.add').first().tap()
  assert.match(await page.locator('h1').innerText(), /5\/5/)
  await button(page, 'Rückgängig').tap()
  assert.match(await page.locator('h1').innerText(), /4\/5/)
  await page.locator('.add').first().tap()
  await button(page, 'Vergleichen').tap()
  await page.locator('.comparison').waitFor()
  await checkAccessibility(page)
  await page.context().close()
  console.log('Mobile Auswahl, Rückgängig und Vergleich geprüft.')
}
async function staticTable(en = false) {
  const page = await open({
    viewport: { width: 320, height: 640 },
    javaScriptEnabled: false,
  })
  await page
    .getByRole('link', {
      name: en ? 'View results in English' : 'Zur Ergebnistabelle',
    })
    .click()
  const rows = await page
    .locator('tbody tr')
    .evaluateAll((rows) => rows.map((row) => Array.from(row.cells).map((c) => c.textContent)))
  const values = Object.values(plans).flatMap((goals) =>
    Object.entries(goals).map(([g, v]) => [
      (en ? englishNames : names)[g],
      String(v.total),
      String(v.warm),
      String(v.missing),
      approx(v.residents, en),
    ]),
  )
  assert.deepEqual(rows, values)
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
  await page.context().close()
  console.log('Ergebnistabelle ohne JavaScript geprüft.', en ? 'EN' : 'DE')
}
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'chrome',
  })
  const intro = await open()
  await button(intro, 'Übersicht').click()
  await intro.reload()
  await intro.locator('.welcome').waitFor()
  await checkAccessibility(intro)
  assert.equal(await intro.locator('.routePhoto img').evaluate((el) => el.naturalWidth), 1150)
  await button(intro, 'Luftlinie · 246 m').press('Enter')
  assert.equal(await intro.locator('.walkTrace').count(), 0)
  await button(intro, 'Modellweg · 528 m').press('Enter')
  assert.equal(await intro.locator('.walkTrace').count(), 1)
  for (const name of ['pruefblatt', 'briefing']) {
    const res = await intro.request.get(url + name + '.pdf')
    assert.equal((await res.body()).toString('ascii', 0, 4), '%PDF')
  }
  await intro.getByRole('link', { name: 'Bezirke vergleichen' }).click()
  assert.equal(await intro.evaluate(() => document.activeElement.id), 'studyTitle')
  assert.match(await intro.locator('.shiftNote').innerText(), /25 Flächen/)
  const study = intro.locator('.districtStudy')
  assert.equal(await study.locator('tbody tr').count(), 13)
  assert.match(await study.innerText(), /140 Flächen/)
  const csv = decodeURIComponent(await study.locator('a').getAttribute('href'))
  assert.match(csv, /Berlin;1648;341;201;26/)
  assert.match(csv, /Marzahn-Hellersdorf;140;4;1;18/)
  await button(intro, 'Marzahn-Hellersdorf').click()
  assert.equal(await intro.getByLabel('Gebiet wählen').inputValue(), 'Marzahn-Hellersdorf')
  await intro.getByRole('button', { name: 'Reichweite', pressed: true, exact: true }).waitFor()
  await button(intro, 'Übersicht').click()
  await button(intro, 'Ganz Berlin').click()
  await button(intro, 'Übersicht').click()
  await button(intro, 'Weg auf der Karte zeigen').click()
  assert.match(await intro.locator('.exampleStats').innerText(), /528/)
  await button(intro, 'Übersicht').click()
  await button(intro, 'Beide Pläne vergleichen').click()
  assert.equal(await intro.getByLabel('Vergleichsplan').inputValue(), 'balance')
  await intro.context().close()
  await numericalChecks()
  await workflows()
  await mobile()
  await preferences()
  await compareAll(await open())
  await compareAll(
    await open({
      viewport: { width: 320, height: 640 },
      isMobile: true,
      hasTouch: true,
    }),
  )
  await compareAll(
    await open({
      locale: 'en-GB',
      colorScheme: 'dark',
      viewport: { width: 320, height: 640 },
      isMobile: true,
      hasTouch: true,
    }),
    true,
  )
  await staticTable()
  await staticTable(true)
  assert.deepEqual(failures, [])
} finally {
  await browser?.close()
  await server.close()
}
