import './static.mjs'
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { zipSync } from 'fflate'
const read = (path) => readFileSync(path, 'utf8')
// Build the local Hairline figure without modifying the vendor kernel.
writeFileSync(
  'public/berlin.js',
  '(() => {\n' +
    ['kernel', 'host', 'berlin'].map((name) => read('src/scene/' + name + '.js')).join('\n') +
    '\n})();\n',
)
const credits = [
  'licenses/sources.txt',
  'LICENSE',
  'licenses/sliding-tabs.txt',
  'licenses/magicui.txt',
  'licenses/hairline.txt',
  'licenses/astryx.txt',
].map(read)
for (const [folder, pkg] of Object.entries(JSON.parse(read('package-lock.json')).packages)) {
  if (
    !folder ||
    !existsSync(folder) ||
    (pkg.dev && !['shadcn', 'tailwindcss'].includes(folder.slice(13)))
  )
    continue
  const files = readdirSync(folder).filter((n) => /^(licen[cs]e|copying|notice)([.-]|$)/i.test(n))
  credits.push(folder.split('node_modules/').pop() + ' ' + pkg.version + ' (' + pkg.license + ')')
  if (folder === 'node_modules/murmurhash-js')
    credits.push(
      read(folder + '/README.md')
        .split('## License')
        .at(-1),
    )
  for (const name of files) {
    const path = folder + '/' + name
    if (statSync(path).isFile()) credits.push(read(path))
  }
}
writeFileSync('public/hinweise.txt', credits.join('\n\n'))
const src = {}
function collect(path) {
  if (
    path === 'reports/links.json' ||
    path === 'reports/competition-release.md' ||
    path === 'public/evidence' ||
    path === 'reports/tests' ||
    path === 'reports/baseline' ||
    path === 'reports/acceptance.json' ||
    path.endsWith('.log')
  )
    return
  // Observations belong to the person doing fieldwork. Only distribute the generator.
  if (path.startsWith('model/wegepruefung') || path.endsWith('text-generate-effect.tsx')) return
  if (statSync(path).isDirectory()) {
    for (const name of readdirSync(path)) {
      if (!name.startsWith('.') && name !== '__pycache__') collect(path + '/' + name)
    }
  } else if (!path.endsWith('.zip') && !path.endsWith('.pyc')) {
    src['stadtquelle/' + path] = new Uint8Array(readFileSync(path))
  }
}
for (const path of [
  'src',
  'public',
  'model',
  'tests',
  'licenses',
  'scripts',
  'reports',
  'submission/kurzbeschreibung.de.txt',
  'submission/datenfeedback.de.md',
  'submission/datenquellen.de.md',
  'submission/methodik.de.md',
  'submission/FORM_CHECKLIST.md',
  'submission/jury-walkthrough.de.md',
  'submission/screenshots',
  'docs/screenshots',
  'docs/methodology.en.md',
  'docs/sources.en.md',
  'docs/walkthrough.de.md',
  'docs/walkthrough.en.md',
  'docs/release.md',
  'docs/release.en.md',
  'TECHNIK.md',
  'TECHNIK.en.md',
  'README.en.md',
  'README.md',
  'LICENSE',
  '.gitignore',
  'package-lock.json',
  'package.json',
  'index.html',
  'tsconfig.json',
  'components.json',
  'vite.config.ts',
])
  collect(path)
writeFileSync('public/stadtquelle-source.zip', zipSync(src, { level: 6 }))
