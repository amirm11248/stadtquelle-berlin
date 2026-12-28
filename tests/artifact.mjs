import { unzipSync, gunzipSync, strFromU8 } from 'fflate'
import { readFileSync, existsSync } from 'node:fs'
import assert from 'node:assert/strict'
const web = unzipSync(readFileSync('StadtQuelle-Berlin-Web.zip'))
const source = unzipSync(web['stadtquelle-source.zip'])
for (const [file, bytes] of Object.entries(source)) {
  assert.ok(
    !/(\.cache|\.runs|\.venv|\.env|\.git\/|\.docx|wegepruefung|node_modules)/.test(file),
    file,
  )
  assert.ok(readFileSync(file.slice('stadtquelle/'.length)).equals(bytes), file)
}
for (const file of [
  'scripts/gate.py',
  'scripts/static.mjs',
  'model/replay.py',
  'model/frozen/mss.json.gz',
  'reports/aerial/index.html',
  'reports/manifest.json',
  'reports/certificates.json',
  'reports/verified.json',
  'tests/competition.mjs',
  'licenses/sources.txt',
  'README.md',
])
  assert.ok(source['stadtquelle/' + file]?.length, file)
for (const page of ['plans.html', 'plaene.html']) {
  const content = strFromU8(web[page])
  assert.equal((content.match(/<tr><th scope="row">/g) || []).length, 390)
}
for (const [file, bytes] of Object.entries(web))
  if (file.endsWith('.html')) {
    for (const [, path] of strFromU8(bytes).matchAll(/(?:href|src)="([^"#?]+).*?"/g)) {
      if (/^[a-z]+:/.test(path)) continue
      const key = new URL(path, 'https://local/' + file).pathname.slice(1)
      assert.ok(web[key] || web[key + 'index.html'], file + ' → ' + path)
    }
  }
assert.equal(
  strFromU8(gunzipSync(web['evidence/scenarios.csv.gz'])),
  readFileSync('reports/scenarios.csv', 'utf8'),
)
for (const doc of [
  'datenfeedback.de.md',
  'datenquellen.de.md',
  'methodik.de.md',
  'FORM_CHECKLIST.md',
  'jury-walkthrough.de.md',
  'kurzbeschreibung.de.txt',
])
  assert.ok(existsSync('submission/' + doc))
assert.ok(readFileSync('submission/kurzbeschreibung.de.txt', 'utf8').length <= 1500)
console.log(Object.keys(web).length, 'web files and', Object.keys(source).length, 'source files')

// Keep the downloadable source and the public notices in sync.
const notices = strFromU8(web['hinweise.txt'])
assert.equal(strFromU8(source['stadtquelle/public/hinweise.txt']), notices)
for (const file of ['LICENSE', 'licenses/sources.txt', 'licenses/sliding-tabs.txt',
  'licenses/magicui.txt', 'licenses/hairline.txt', 'licenses/astryx.txt']) {
  const notice = readFileSync(file, 'utf8')
  assert.equal(strFromU8(source['stadtquelle/' + file]), notice, file)
  assert.ok(notices.includes(notice), file)
}
