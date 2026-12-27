import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
const { plans, bases, version } = JSON.parse(readFileSync('public/data/budgets.json'))
mkdirSync('public/evidence', { recursive: true })
for (const name of [
  'aerial',
  'data-quality.json',
  'manifest.json',
  'catalogue.json',
  'desktop-audit.json',
  'desktop-audit.csv',
  'certificates.json',
  'scenarios.csv',
  'site-windows.json',
  'verified.json',
  'C1-25.json',
  'C1-50.json',
])
  cpSync('reports/' + name, 'public/evidence/' + name, { recursive: true })
writeFileSync('public/evidence/scenarios.csv.gz', gzipSync(readFileSync('reports/scenarios.csv')))
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
for (const en of [false, true]) {
  const t = (de, english) => (en ? english : de)
  const names = {
    reach: t('Reichweite', 'Reach'),
    balance: t('Kompromiss', 'Balance'),
    heat: t('Hitze', 'Heat'),
    homes: t('Wohnen', 'Residents'),
    equity: t('Gerechtigkeit', 'Equity'),
    robust: t('Mit Abstand', 'Margin'),
  }
  const title = t('Alle Standortbudgets', 'All site budgets')
  let page =
    '<!doctype html><html lang="' +
    t('de', 'en') +
    '"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>StadtQuelle · ' +
    title +
    '</title><style>body{font:1rem/1.5 system-ui;max-width:62rem;margin:2rem auto;padding:0 4%;color:#14233b}div{overflow:auto}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}th,td{text-align:right;border-bottom:1px solid #cbd4df;padding:.4rem}th:first-child{text-align:left}a{color:#1444bf}nav a{display:inline-block;margin:0 1rem .5rem 0}caption{text-align:left}</style><main><h1>' +
    title +
    '</h1><p>StadtQuelle Berlin · C0 · ' +
    version +
    ' · 18.12.2026 · 300 m</p><p>' +
    t(
      'K begrenzt die Anzahl neuer Brunnen. Bei fünf sind es genau fünf. Bezirkspläne gelten einzeln. Neu zählt zusätzliche Spiel- und Bewegungsflächen. Warm bedeutet PET ≥ 35 °C, ? fehlende PET. E zählt neue Flächen in Quartieren mit niedrigem oder sehr niedrigem Status (MSS 12/2024), Q solche bis 280 m bei festem Bestand. Personen wohnen in neu erreichten Zensuszellen (2022). Baubarkeit offen.',
      'K limits new sites. Five means exactly five. District plans are independent. New counts additional play and activity records. Hot means PET ≥ 35 °C, ? missing PET. E counts new areas in low or very low status neighbourhoods (MSS Dec 2024), Q those within 280 m at fixed baseline. People live in newly reached census cells (2022). Feasibility unknown.',
    ) +
    '</p><a href="./">StadtQuelle</a> · <a href="./evidence/scenarios.csv.gz">CSV (gzip)</a> · <a href="./hinweise.txt">' +
    t('Quellen', 'Sources') +
    '</a><nav>' +
    Object.keys(bases)
      .map((d, i) => '<a href="#d' + i + '">' + esc(d) + '</a>')
      .join('') +
    '</nav>'
  for (const [i, [d, [base, n]]] of Object.entries(bases).entries()) {
    page +=
      '<h2 id="d' +
      i +
      '">' +
      esc(d) +
      '</h2><div tabindex="0" role="region" aria-label="' +
      esc(d) +
      '"><table><caption>' +
      t('Bestand', 'Existing') +
      ' · ' +
      base +
      ' / ' +
      n +
      '</caption><thead><tr>' +
      [
        'K',
        t('Plan', 'Plan'),
        t('Genutzt', 'Used'),
        t('Neu', 'New'),
        t('Warm', 'Hot'),
        '?',
        'E',
        'Q',
        t('Personen', 'People'),
      ]
        .map((h) => '<th scope="col">' + h + '</th>')
        .join('') +
      '</tr></thead><tbody>'
    for (const [k, a] of Object.entries(plans))
      for (const [g, r] of Object.entries(a[d])) {
        page +=
          '<tr><th scope="row">' +
          k +
          '</th><td><a href="./#schema=2&amp;v=' +
          version +
          '&amp;k=' +
          k +
          '&amp;bezirk=' +
          encodeURIComponent(d) +
          '&amp;ziel=' +
          g +
          '">' +
          names[g] +
          '</a></td>' +
          [r.ids.length, r.total, r.warm, r.missing, r.E, r.Q, r.residents]
            .map((x) => '<td>' + x + '</td>')
            .join('') +
          '</tr>'
      }
    page += '</tbody></table></div>'
  }
  writeFileSync('public/' + t('plaene', 'plans') + '.html', page + '</main></html>')
}
