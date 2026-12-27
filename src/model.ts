export type Point = [number, number] // longitude, latitude
export interface Site {
  id: number
  key: string
  name: string
  area: string
  district: string
  tapDistrict: string
  pet: number | null
  point: Point
  tap: Point
  gap: number
  air: number
  walk: number | null
  airTap: number
  walkTap?: number
  reach: [number, number][]
  homes: number[]
}
export interface Water {
  id: number
  name: string
  point: Point
  tap: Point
  district: string
  kind: string
}
export interface Example {
  id: number
  length: number
  path: Point[]
}
export type Goal = 'reach' | 'balance' | 'heat' | 'homes' | 'equity' | 'robust'
export type Plan = Goal | 'own'
export type Mode = 'map' | 'edit' | 'compare' | 'example'
export const budgets = [1, 3, 5, 10, 20]
export type Catalogue = {
  schema: number
  version: string
  low: string[]
  plans: Record<number, Model['plans']>
  bases: Record<string, [number, number]>
}
export interface Model {
  curve?: number[]
  windows?: number[]
  catalogue?: Catalogue
  context?: [string | null, number | null, string][]

  version: string
  sites: Site[]
  water: Water[]
  examples: Example[]
  cells: [string, number, Point][]
  population: Record<string, number>
  existing: Record<string, number>
  plans: Record<
    string,
    Record<Goal, { ids: number[]; total: number; warm: number; missing: number; residents: number }>
  >
}
export const names = {
  reach: 'Reichweite',
  balance: 'Kompromiss',
  heat: 'Hitze',
  homes: 'Wohnen',
  equity: 'Gerechtigkeit',
  robust: 'Mit Abstand',
  own: 'Meine Auswahl',
}
export const goals = Object.keys(names).slice(0, 4) as Goal[]
export const hot = (s: Site) => s.pet !== null && s.pet >= 35
export const isNew = (walk: number | null, range = 300) => walk === null || walk > range
export const local = (district: string, scope: string) => scope === 'Berlin' || district === scope
export const pretty = (s: Site) => {
  const special: Record<string, string> = {
    'Friedenstraße 10-12, Spiel': 'Friedenstraße',
    'Krautstraße 25-29, Spiel': 'Krautstraße',
    'Spektegrünzug A-(KS)-Jenneweg 1': 'Spektegrünzug',
    'Waldstr. zw. Wiclefstr. u. Waldenserstr.': 'Waldstraße',
    'Sewanstr. 251 / Aktiv & Fitness': 'Sewanstraße',
    'Landstadt Gatow (KS)': 'Landstadt Gatow',
    'Hausburgpark - Spielplatz 1': 'Hausburgpark',
    'Schudomastrasse 23': 'Schudomastraße 23',
    'Solmsstr. neben 38, Spiel Bolz Basket': 'Solmsstraße neben Nr. 38',
    Weserstrasse: 'Weserstraße',
  }
  return (
    special[s.name] ||
    s.name
      .replace(/\s*[-,/]?\s*(Spielplatz|Spielpl\.|Spielp|Spiel|Sp\.)$/i, '')
      .replace(/str\./g, 'straße')
      .replace(/\s+/g, ' ')
      .trim() ||
    s.name
  )
}
export function coveredAreas(m: Model, ids: number[], scope: string, range: number) {
  const areas = new Set<number>()
  let overlaps = 0
  for (const id of new Set(ids)) {
    const site = m.sites[id]
    if (!site || !local(site.district, scope)) continue
    for (const [j, d] of site.reach) {
      const target = m.sites[j]
      if (d > range || !local(target.district, scope) || !isNew(target.walk, range)) continue
      if (areas.has(j)) overlaps++
      areas.add(j)
    }
  }
  const places = [...areas].map((j) => m.sites[j])
  return {
    areas,
    total: areas.size,
    overlaps,
    places,
    warm: places.filter(hot).length,
    missing: places.filter((s) => s.pet === null).length,
  }
}
// The compact, prefiltered housing grid is valid only for the 300 m main view.
// Other distances use residential.json with separate distances for existing and new taps.
export function evaluate(m: Model, ids: number[], scope: string) {
  const cells = new Set<number>()
  for (const id of new Set(ids)) {
    const site = m.sites[id]
    if (!site || !local(site.district, scope)) continue
    for (const j of site.homes) if (local(m.cells[j][0], scope)) cells.add(j)
  }
  const people = [...cells].reduce((n, j) => n + m.cells[j][1], 0)
  const areas = coveredAreas(m, ids, scope, 300)
  const distances = areas.places.map((s) =>
    Math.min(...ids.map((i) => m.sites[i]?.reach.find(([j]) => j === s.id)?.[1] ?? Infinity)),
  )
  const E = areas.places.filter((s) => [3, 4].includes(m.context?.[s.id]?.[1] ?? 0)).length
  const unknown = areas.places.filter((s) => m.context?.[s.id]?.[1] == null).length
  const U = areas.places.filter((s) => m.catalogue?.low.includes(s.district)).length
  const Q = distances.filter((d) => d <= 280).length
  return { ...areas, cells, people, E, U, unknown, Q, distances }
}
export type Result = ReturnType<typeof evaluate>
export function changes(a: Result, b: Result) {
  return {
    same: a.places.filter((s) => b.areas.has(s.id)),
    lost: a.places.filter((s) => !b.areas.has(s.id)),
    added: b.places.filter((s) => !a.areas.has(s.id)),
  }
}
export const changeNames = { same: 'Bleiben', lost: 'Fallen weg', added: 'Kommen hinzu' }
export type Group = keyof typeof changeNames
export function separation([x, y]: Point, [u, v]: Point) {
  const rad = Math.PI / 180
  return (
    12742000 *
    Math.asin(
      Math.sqrt(
        Math.sin(((v - y) * rad) / 2) ** 2 +
          Math.cos(y * rad) * Math.cos(v * rad) * Math.sin(((u - x) * rad) / 2) ** 2,
      ),
    )
  )
}
export function replacements(m: Model, ids: number[], id: number, scope: string, people: boolean) {
  const target = evaluate(m, ids, scope)
  return m.sites.filter((s) => {
    if (!local(s.district, scope) || ids.includes(s.id) || separation(s.tap, m.sites[id].tap) < 100)
      return false
    const test = evaluate(
      m,
      ids.map((k) => (k === id ? s.id : k)),
      scope,
    )
    return (
      test.total >= target.total &&
      (people ? test.people >= target.people : test.warm >= target.warm)
    )
  })
}
export interface Residential {
  cells: Record<number, [string, number, number | null]>
  links: [number, number][][]
}
export function residentCount(
  model: Model,
  data: Residential,
  ids: number[],
  scope: string,
  radius: number,
) {
  const seen = new Set<number>()
  let count = 0
  if (radius < 200 || radius > 400 || !Number.isFinite(radius))
    throw new RangeError('Supported distances: 200–400 m')
  for (const id of new Set(ids)) {
    const site = model.sites[id]
    if (!site || !local(site.district, scope)) continue
    for (const [k, d] of data.links[id]) {
      const [district, people, existing] = data.cells[k]
      if (
        d <= radius &&
        (existing === null || existing > radius) &&
        !seen.has(k) &&
        local(district, scope)
      ) {
        seen.add(k)
        count += people
      }
    }
  }
  return count
}
export function sharedGain(single: Result, combined: Result, rest: Result, goal: Goal) {
  const key = goal === 'homes' ? 'people' : goal === 'heat' ? 'warm' : 'total'
  return single[key] + rest[key] - combined[key]
}
export const detourMeters = (length: number, air: number) => Math.round(length - air)
export const walkLabel = (distance: number) =>
  distance > 0 && distance < 0.5 ? '< 1' : String(Math.round(distance))
export function download(
  m: Model,
  ids: number[],
  area: string,
  goal: Plan,
  objective: Goal,
  en: boolean,
  labels: typeof names,
  k = 5,
) {
  const t = (de: string, eng: string) => (en ? eng : de)
  const overall = evaluate(m, ids, area)
  const base = m.sites.filter((s) => local(s.district, area))
  const population = Object.entries(m.population)
    .filter(([d]) => local(d, area))
    .reduce((a, [, n]) => a + n, 0)
  const rows: (string | number)[][] = [
    [
      'C0 · v2',
      'K',
      k,
      t('Genutzt', 'Used'),
      ids.length,
      'MSS 12/2024 · ' + t('niedrig/sehr niedrig', 'low/very low'),
      overall.E,
      t('unbekannt', 'unknown'),
      overall.unknown,
      '≤280 m / 300 m',
      overall.Q,
    ],
    [
      t(
        'Gerechtigkeit und Abstand · mindestens 80 % des Maximums. Status im Quartier, keine Personendaten.',
        'Equity and margin · at least 80% of maximum. Neighbourhood status, no personal data.',
      ),
    ],

    [
      'StadtQuelle Berlin',
      t('Prüfliste für mögliche Trinkbrunnen', 'Drinking fountain site checklist'),
      t('18.12.2026', '18 Dec 2026'),
      t('Datenversion', 'Data version'),
      m.version,
    ],
    [
      t('Gebiet', 'Area'),
      area,
      'Plan',
      labels[goal],
      t('Ziel', 'Goal'),
      labels[objective],
      t('Modellweg bis 300 m', 'Modelled walk up to 300 m'),
    ],
    [
      t('Auswertbare Flächen', 'Eligible play areas'),
      base.length,
      t('Im Bestand', 'Already served'),
      base.filter((s) => !isNew(s.walk)).length,
      t('Neu', 'Newly served'),
      overall.total,
      t('Davon PET ≥ 35 °C', 'Of which PET ≥ 35 °C'),
      overall.warm,
      t('PET fehlt', 'Missing PET'),
      overall.missing,
    ],
    [
      t('Auswertbare Wohnbevölkerung', 'Residents in the model'),
      population,
      t('Zusätzlich in Reichweite', 'Additional residents served'),
      overall.people,
      t('Zensus 15.05.2022', 'Census 15 May 2022'),
    ],
    [
      t('Vor Ort prüfen', 'Verify on site'),
      t(
        'Zugang, Sperren, Leitungen, Entwässerung und Betrieb. Keine Bauempfehlung.',
        'Check access, closures, pipes, drainage and operation. Construction feasibility is unconfirmed.',
      ),
    ],
    [],
    [
      t('Nr.', 'No.'),
      t('Modell-ID', 'Model ID'),
      t('Standort', 'Site'),
      t('Bezirk der Spielfläche', 'Play area district'),
      t('Bezirk des Prüfpunkts', 'Proposed site district'),
      'PIT-ID',
      t('Breite', 'Latitude'),
      t('Länge', 'Longitude'),
      t('Nur durch diesen Ort – Flächen', 'Play areas served only by this site'),
      t('Nur durch diesen Ort – davon warm', 'Of which hot'),
      t('Nur durch diesen Ort – Wohnbevölkerung', 'Residents served only by this site'),
      t('Datum', 'Date'),
      t('Prüfart', 'Type of check'),
      t('Zugang', 'Access'),
      t('Sperren', 'Closures'),
      t('Leitungen', 'Pipes'),
      t('Entwässerung', 'Drainage'),
      t('Betrieb', 'Operation'),
      t('Entscheidung', 'Decision'),
      t('Quelle', 'Source'),
      'C0-ID',
      t('Zuwachs je Schritt', 'Sequential gain'),
      t('Rechnerisch geprüft', 'Calculation checked'),
      t('Bildprüfung', 'Image review'),
      t('Anbindung (m)', 'Connector (m)'),
      'MSS 3/4 · Δ',
      '≤280 m · Δ',
    ],
    ...ids.map((i, k) => {
      const s = m.sites[i]
      const rest = evaluate(
        m,
        ids.filter((j) => j !== i),
        area,
      )
      return [
        k + 1,
        i,
        s.name,
        s.district,
        s.tapDistrict,
        s.key,
        s.tap[1],
        s.tap[0],
        overall.total - rest.total,
        overall.warm - rest.warm,
        overall.people - rest.people,
        ...Array(8).fill(''),
        new URL('./hinweise.txt', location.href).href,
        'C0/' + s.key,
        evaluate(m, ids.slice(0, k + 1), area).total - evaluate(m, ids.slice(0, k), area).total,
        'audit.py',
        m.windows?.includes(i)
          ? new URL('./evidence/aerial/index.html#p' + i, location.href).href
          : t('ungeprüft', 'not reviewed'),
        s.gap,
        overall.E - rest.E,
        overall.Q - rest.Q,
      ]
    }),
    [],
    [
      t('Neu erreichte Fläche', 'Newly served play area'),
      'PIT-ID',
      t('Bezirk', 'District'),
      t('PET 14 Uhr (°C)', 'PET at 2 pm (°C)'),
      t('Kürzester Modellweg (m)', 'Shortest modelled walk (m)'),
      t('Erreichbare Vorschläge', 'Proposed sites within reach'),
      'PLR',
      'MSS 12/2024',
    ],
    ...overall.places.map((s) => {
      const dist = ids.map((i) => m.sites[i].reach.find(([j]) => j === s.id)?.[1] ?? Infinity)
      return [
        s.name,
        s.key,
        s.district,
        s.pet ?? t('unbekannt', 'unknown'),
        Math.min(...dist),
        dist.flatMap((d, i) => (d <= 300 ? [i + 1] : [])).join(', '),
        m.context?.[s.id]?.[0] ?? '?',
        m.context?.[s.id]?.[1] ?? '?',
      ]
    }),
    [],
    [
      t('Quellen', 'Sources'),
      'Geoportal Berlin, DL-DE-Zero 2.0',
      'Zensus 2022 © Statistische Ämter des Bundes und der Länder, 2024, DL-DE/BY-2.0',
    ],
    [
      t(
        'Zensus 2022 · Berliner Ausschnitt, Modellrechnung',
        '2022 Census · Berlin data, model estimates',
      ),
      'https://www.destatis.de/static/DE/zensus/gitterdaten/Zensus2022_Bevoelkerungszahl.zip',
      'https://www.govdata.de/dl-de/by-2-0',
    ],
    [t('Szenario', 'Scenario'), location.href],
  ]
  const csv = rows
    .map((row) =>
      row
        .map((v) => {
          const value =
            typeof v === 'number'
              ? en
                ? String(v)
                : String(v).replace('.', ',')
              : v.replace(/^[\s]*[=+@-]/, "'$&")
          return '"' + value.replaceAll('"', '""') + '"'
        })
        .join(en ? ',' : ';'),
    )
    .join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.download = 'StadtQuelle-' + area + '-' + labels[goal] + '.csv'
  link.href = url
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
export async function fetchJSON<T>(path: string): Promise<T> {
  const response = await fetch('./data/' + path)
  if (!response.ok) throw Error(path)
  return response.json()
}

/** Sensitivity only. Connected components of the newly covered area points,
 * not inferred park identities or a new optimization. */
export function nearbyGroups(places: Site[], meters: number) {
  const unseen = new Set(places)
  const groups: Site[][] = []
  for (const seed of places) {
    if (!unseen.delete(seed)) continue
    const queue = [seed]
    for (const site of queue) {
      for (const other of unseen) {
        if (separation(site.point, other.point) <= meters) {
          queue.push(other)
          unseen.delete(other)
        }
      }
    }
    groups.push(queue)
  }
  return groups
}
