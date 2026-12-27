import { readFileSync, readdirSync, writeFileSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { zipSync, unzipSync } from 'fflate'
import assert from 'node:assert/strict'

// Keep index.html at the archive root for hosts that accept a ZIP upload.
const files = {}
for (const name of readdirSync('dist', { recursive: true, withFileTypes: true })) {
  if (!name.isFile() || name.name.startsWith('.')) continue
  const path = join(name.parentPath, name.name)
  const key = path.slice('dist/'.length).replaceAll('\\', '/')
  files[key] = new Uint8Array(readFileSync(path))
}
for (const key of [
  'index.html',
  'ergebnisse.html',
  'results.html',
  'preferences.js',
  'results.js',
  'hinweise.txt',
  'stadtquelle-source.zip',
  'data/plans.json',
  'data/budgets.json',
  'data/context.json',
  'plaene.html',
  'plans.html',
  'drop.svg',
  'pruefblatt.pdf',
  'briefing.pdf',
  'evidence/scenarios.csv.gz',
  'data/residential.json',
  'data/variants.json',
]) {
  assert.ok(files[key]?.length, key + ' fehlt')
}
const archive = zipSync(files, { level: 6 })
const result = unzipSync(archive)
for (const [key, bytes] of Object.entries(files)) assert.deepEqual(result[key], bytes, key)
const target = 'StadtQuelle-Berlin-Web.zip'
writeFileSync(target + '.tmp', archive)
renameSync(target + '.tmp', target)
console.log(target, Object.keys(files).length, 'Dateien geprüft.')
