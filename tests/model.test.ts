import { readLink, writeLink } from '../src/links'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  residentCount,
  sharedGain,
  detourMeters,
  walkLabel,
  coveredAreas,
  nearbyGroups,
  changes,
  evaluate,
  goals,
  isNew,
  local,
  replacements,
  type Model,
} from '../src/model'
const read = (key: string) => JSON.parse(readFileSync('public/data/' + key + '.json', 'utf-8'))
const m: Model = { ...read('places'), plans: read('plans') }
const radii = read('radii')
const residential = read('residential')
const berlin = m.plans.Berlin
test('Referenzlauf', () => {
  assert.equal(m.sites.length, 1648)
  assert.equal(m.sites.filter((s) => s.pet === null).length, 88)
  assert.equal(m.water.length, 219)
  assert.equal(m.sites.filter((s) => s.air <= 300).length, 341)
  assert.equal(m.sites.filter((s) => !isNew(s.walk)).length, 201)
  assert.equal(Object.keys(m.plans).length, 13)
  assert.deepEqual(
    goals.slice(0, 3).map((g) => [berlin[g].total, berlin[g].warm, berlin[g].missing]),
    [
      [26, 6, 3],
      [21, 11, 0],
      [15, 15, 0],
    ],
  )
  const diff = changes(
    evaluate(m, berlin.reach.ids, 'Berlin'),
    evaluate(m, berlin.balance.ids, 'Berlin'),
  )
  assert.deepEqual([diff.same.length, diff.lost.length, diff.added.length], [11, 15, 10])
  assert.deepEqual(
    goals.slice(0, 3).map((g) => m.plans.Lichtenberg[g].total),
    [18, 15, 10],
  )
  assert.equal(
    Object.values(m.population).reduce((a, b) => a + b),
    3289464,
  )
  assert.equal(replacements(m, berlin.balance.ids, 855, 'Berlin', false).length, 2)
  assert.equal(replacements(m, berlin.balance.ids, 1593, 'Berlin', false).length, 0)
})
for (const [area, plan] of Object.entries(m.plans)) {
  test(area + ' – 4 Ziele und alle Weggrenzen', () => {
    for (const g of goals) {
      const score = evaluate(m, plan[g].ids, area)
      assert.equal(score.people, plan[g].residents)
      assert.equal(score.missing, plan[g].missing)
      assert.ok(score.places.every((s) => local(s.district, area) && isNew(s.walk)))
    }
    for (const radius of [200, 280, 300, 320, 400]) {
      for (const g of goals) {
        const r = radii[area][radius][g]
        const score = coveredAreas(m, r.ids, area, radius)
        assert.equal(new Set(r.ids).size, 5)
        assert.equal(score.total, r.total)
        assert.equal(residentCount(m, residential, r.ids, area, radius), r.residents)
        assert.equal(score.warm, r.warm)
        assert.equal(score.missing, r.missing)
        assert.ok(r.ids.every((i: number) => local(m.sites[i].district, area)))
      }
    }
  })
}
test('Leere Menge, Randwerte, Doppelzählung, Gebiet, Bestand und fehlender Weg', () => {
  const fake = {
    ...m,
    sites: m.sites.slice(0, 5).map((s, id) => ({
      ...s,
      walk: id === 3 ? 300 : null,
      reach: [
        [0, 300],
        [1, 300.001],
        [2, 50],
        [3, 100],
        [4, 100],
      ] as [number, number][],
      district: id === 4 ? 'Pankow' : 'Mitte',
      homes: [0],
    })),
    cells: [['Mitte', 17, [13, 52]]],
  } as Model
  assert.equal(evaluate(fake, [], 'Mitte').total, 0)
  assert.equal(evaluate(fake, [-1, 4], 'Mitte').total, 0)
  const r = evaluate(fake, [0, 0, 1], 'Mitte')
  assert.deepEqual([...r.areas], [0, 2])
  assert.equal(r.people, 17)
  assert.equal(r.overlaps, 2)
  assert.equal(coveredAreas(fake, [0], 'Mitte', 299).total, 2)
})
test('Nahe Teilflächen werden bei beiden Prüfabständen genau einmal gruppiert', () => {
  const places = evaluate(m, berlin.reach.ids, 'Berlin').places
  assert.deepEqual(
    [50, 100].map((d) => nearbyGroups(places, d).length),
    [24, 16],
  )
  for (const d of [50, 100]) {
    const groups = nearbyGroups(places, d)
    assert.equal(new Set(groups.flat()).size, 26)
    assert.equal(groups.flat().length, 26)
  }
})

test('Referenz für die Wohnzahlen aus separater Netzberechnung', () => {
  const expected: Record<string, number[]> = {
    '200': [5243, 4169, 4169, 11269],
    '280': [6921, 6109, 5242, 20295],
    '300': [7896, 4866, 5353, 22495],
    '320': [9255, 9699, 7620, 25369],
    '400': [14943, 15919, 10835, 36132],
  }
  for (const [r, row] of Object.entries(expected))
    assert.deepEqual(
      goals.map((g) => radii.Berlin[r][g].residents),
      row,
    )
})
test('Wohnzelle zählt einmal und scheidet beim Erreichen des Bestands aus', () => {
  const grid = {
    cells: { 7: ['Mitte', 100, 320] as [string, number, number] },
    links: [[[7, 220] as [number, number]], [[7, 270] as [number, number]]],
  }
  assert.deepEqual(
    [200, 220, 300, 320].map((r) => residentCount(m, grid, [0, 1], 'Berlin', r)),
    [0, 100, 100, 0],
  )
  assert.equal(residentCount(m, grid, [0, 1], 'Pankow', 300), 0)
})
test('Boxhagener Platz im Wohnplan hat keinen gleichwertigen Ersatz', () => {
  assert.deepEqual(replacements(m, berlin.homes.ids, 624, 'Berlin', true), [])
  assert.equal(
    evaluate(
      m,
      berlin.homes.ids.map((i) => (i === 624 ? 0 : i)),
      'Berlin',
    ).people,
    17342,
  )
})
test('Acht Berliner Lösungen vor dem letzten Gleichstand', () => {
  const variants = read('variants') as { ids: number[]; residents: number }[]
  assert.equal(variants.length, 8)
  for (const v of variants) {
    const r = evaluate(m, v.ids, 'Berlin')
    assert.deepEqual([r.total, r.warm, r.people], [26, 6, v.residents])
  }
  assert.equal(variants[0].residents, 7953)
})
test('Herkunftsbezirk und Vorschlagsbezirk sind getrennt', () => {
  assert.deepEqual(
    m.sites.filter((s) => s.district !== s.tapDistrict).map((s) => s.id),
    [631, 632, 838, 887],
  )
})
test('Links erhalten Auswahl, Kriterien, Filter, Ebenen und Ausschnitt', () => {
  const { state } = readLink(
    m,
    '#ansicht=compare&orte=617,629&von=own&zu=balance&regel=homes&gruppe=added&flaeche=855&ebenen=water,play',
  )
  const frame = { center: [13.4, 52.5] as [number, number], zoom: 13 }
  const link = writeLink(m, state, frame)
  assert.ok(link.includes(m.version))
  assert.equal(readLink(m, link.replace(m.version, 'old')).changed, true)
  assert.deepEqual(readLink(m, link), { state, frame, changed: false })
  assert.deepEqual(
    readLink(m, link.replace(m.sites[617].key.split(':')[1], 'missing')).state.own,
    [629],
  )
})

test('Veraltete oder ungültige Ortslinks markieren keine unbeteiligte Fläche', () => {
  const link = readLink(m, '#ansicht=compare&von=reach&zu=balance&gruppe=lost&flaeche=855')
  assert.equal(link.state.targetId, null)
  assert.equal(link.changed, true)
  const detail = readLink(m, '#ort=617&flaeche=855')
  assert.equal(detail.state.targetId, null)
  assert.equal(detail.changed, true)
  const valid = readLink(m, '#ansicht=compare&von=reach&zu=balance&gruppe=added&flaeche=855')
  assert.equal(valid.state.targetId, 855)
  assert.equal(valid.changed, false)
})
test('Gebietsfilter und Mehrfachauswahl gelten auch in der Wohnkurve', () => {
  for (const d of [200, 280, 300, 320, 400]) {
    assert.equal(residentCount(m, residential, [42, -1], 'Mitte', d), 0)
    assert.equal(
      residentCount(m, residential, [42, 42], 'Berlin', d),
      residentCount(m, residential, [42], 'Berlin', d),
    )
  }
  for (const s of m.sites)
    for (const district of ['Berlin', s.district]) {
      assert.equal(
        residentCount(m, residential, [s.id], district, 300),
        evaluate(m, [s.id], district).people,
      )
    }
})
test('Überlappungen richten sich nach dem ausgewählten Ziel', () => {
  const a = evaluate(m, [4], 'Berlin'),
    b = evaluate(m, [38], 'Berlin'),
    both = evaluate(m, [4, 38], 'Berlin')
  assert.equal(sharedGain(a, both, b, 'reach'), 0)
  assert.equal(sharedGain(a, both, b, 'homes'), 306)
})
test('Umweg erst nach dem Subtrahieren runden und kurze Wege kennzeichnen', () => {
  const example = m.examples.find((e) => e.id === 27)!
  assert.equal(detourMeters(example.length, m.sites[27].air), 29)
  assert.equal(walkLabel(0.24), '< 1')
  assert.equal(walkLabel(0), '0')
})
test('1.300 eigene Pläne mit einer bis fünf Stationen, fünf Weggrenzen', () => {
  let seed = 8127
  for (const district of Object.keys(m.plans)) {
    const eligible = m.sites.filter((s) => local(s.district, district))
    for (let trial = 0; trial < 100; trial++) {
      const ids = Array.from({ length: 1 + (trial % 5) }, () => {
        seed = (seed * 16807) % 2147483647
        return eligible[seed % eligible.length].id
      })
      const shortest = new Map<number, number>()
      for (const i of ids)
        for (const [k, d] of residential.links[i])
          shortest.set(k, Math.min(shortest.get(k) ?? Infinity, d))
      for (const radius of [200, 280, 300, 320, 400]) {
        let expected = 0
        for (const [k, d] of shortest) {
          const [area, n, prior] = residential.cells[k]
          if (
            (district === 'Berlin' || area === district) &&
            d <= radius &&
            radius < (prior ?? Infinity)
          )
            expected += n
        }
        assert.equal(residentCount(m, residential, ids, district, radius), expected)
        if (radius === 300) assert.equal(evaluate(m, ids, district).people, expected)
      }
    }
  }
})
const extended: Model = { ...m, context: read('context'), catalogue: read('budgets') }
test('All certified scenarios agree with browser unions and stable links', () => {
  let count = 0
  for (const [k, plans] of Object.entries(extended.catalogue!.plans))
    for (const [area, family] of Object.entries(plans))
      for (const [goal, plan] of Object.entries(family)) {
        const r = evaluate(extended, plan.ids, area)
        for (const key of ['total', 'warm', 'missing', 'E', 'Q', 'U', 'unknown'] as const)
          assert.equal(r[key], (plan as any)[key])
        assert.equal(r.people, plan.residents)
        assert.ok(r.Q <= r.total)
        const link = readLink(
          extended,
          '#' + new URLSearchParams({ k, bezirk: area, ziel: goal, ort: m.sites[plan.ids[0]].key }),
        )
        assert.equal(link.state.focus, plan.ids[0])
        assert.deepEqual(readLink(extended, writeLink(extended, link.state)), link)
        count++
      }
  assert.equal(count, 390)
})
test('Legacy, unequal resources, unsupported schema, K, radius and comparison restoration', () => {
  assert.equal(readLink(extended, '#ziel=reach').state.k, 5)
  for (const bad of [
    'k=2',
    'k=0',
    'k=-5',
    'k=1e1',
    'k=999',
    'schema=3',
    'radius=400',
    'ziel=__proto__',
  ])
    assert.ok(readLink(extended, '#' + bad).changed)
  const pair = readLink(extended, '#ansicht=compare&von=reach&zu=reach&a=1&b=20')
  assert.deepEqual(readLink(extended, writeLink(extended, pair.state)), pair)
})
test('Fixed stock, unknown MSS and precise boundary with overlap', () => {
  const fixture: Model = {
    ...m,
    sites: m.sites.slice(0, 5).map((s, id) => ({
      ...s,
      walk: id === 0 ? 300 : null,
      homes: [],
      reach: [
        [0, 1],
        [1, 280],
        [2, 280.001],
        [3, 300],
        [4, 300.001],
      ],
    })),
    context: [
      [null, null, ''],
      ['a', 4, ''],
      ['a', 2, ''],
      [null, null, ''],
      ['b', 3, ''],
    ],
  }
  const r = evaluate(fixture, [0, 1], 'Berlin')
  assert.deepEqual([r.total, r.Q, r.E, r.unknown], [3, 1, 1, 1])
})
