import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'

const read = (file: string) => readFileSync(file, 'utf8')
const pages = ['README.md', 'TECHNIK.md', 'docs/release.md', 'docs/walkthrough.de.md']
const english = (file: string) => file.replace(/(?:\.de)?\.md$/, '.en.md')
const guides = ['docs/methodology.en.md', 'docs/sources.en.md']

test('Language switches and local documentation links resolve', () => {
  for (const file of [...pages, ...pages.map(english), ...guides]) {
    const text = read(file)
    const language = text.split('\n')[0]
    assert.match(language, /^\*\*\[Deutsch\]\(.+?\) \| \[English\]\(.+?\)\*\*/)
    for (const [, url] of text.matchAll(/(?:\]\(|src=")([^)"]+)/g)) {
      if (url.startsWith('https://')) continue
      const [path, anchor] = url.split('#')
      const target = join(dirname(file), path)
      assert.ok(existsSync(target), file + ' → ' + target)
      if (anchor) {
        const ids = [...read(target).matchAll(/^#+ (.+)$/gm)].map(([, heading]) =>
          heading.toLowerCase().replaceAll(' ', '-'),
        )
        assert.ok(ids.includes(anchor), url)
      }
    }
  }
  for (const file of pages) {
    const name = file.split('/').pop()!
    const links = '**[Deutsch](' + name + ') | [English](' + english(name) + ')**'
    for (const version of [file, english(file)]) assert.ok(read(version).startsWith(links))
  }
})

test('Both READMEs match the release, commands and screenshot sequence', () => {
  const { plans, version } = JSON.parse(read('public/data/budgets.json'))
  const de = read('README.md')
  const en = read('README.en.md')
  for (const pattern of [/^#+ /gm, /^```sh[^]*?^```/gm]) {
    assert.deepEqual(de.match(pattern), en.match(pattern))
  }
  const goals = ['reach', 'balance', 'heat', 'homes', 'equity', 'robust']
  const expected = goals.map((key) => {
    const plan = plans[5].Berlin[key]
    return [plan.total, plan.warm, plan.E, plan.Q, plan.residents]
  })
  for (const text of [de, en]) {
    assert.ok(text.includes(version))
    const rows = text.split('\n').filter((line) => /^\| [^|]+ \| \d/.test(line))
    assert.deepEqual(rows.map((line) =>
      line.split('|').slice(2, -1).map((value) => Number(value.replace(/[.,]/g, ''))),
    ), expected)
    const images = [...text.matchAll(/docs\/screenshots\/([\w.-]+)\.webp/g)].map((m) => m[1])
    const names = ['home-1440', text === en ? 'map-1440' : 'berlin-reichweite-1440', 'map-390', 'compare-1440']
    assert.deepEqual(images, names.map((name) => text === en ? name + '.en' : name))
  }
})
