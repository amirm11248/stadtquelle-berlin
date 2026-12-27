import {
  evaluate,
  goals,
  budgets,
  local,
  type Model,
  type Mode,
  type Goal,
  type Plan,
  type Group,
  type Point,
} from './model'

export const layerNames = {
  water: 'Bestehende Brunnen',
  play: 'Spielflächen',
  heat: 'Warme Flächen',
  border: 'Bezirksgrenzen',
  cells: 'Neue Wohnzellen',
}
export type Layer = keyof typeof layerNames
export const layerKeys = Object.keys(layerNames) as Layer[]
export const defaultLayers = (goal: Goal) => ({
  water: true,
  play: false,
  heat: goal === 'heat',
  border: true,
  cells: goal === 'homes',
})
export type Frame = { center: Point; zoom: number }
export type State = {
  k: number
  aK: number
  bK: number
  scope: string
  mode: Mode
  goal: Goal
  ownGoal: Goal
  own: number[]
  from: Plan
  to: Plan
  focus: number | null
  example: number
  group: Group | null
  targetId: number | null
  layers: ReturnType<typeof defaultLayers>
}
export function readLink(model: Model, hash: string) {
  const q = new URLSearchParams(hash.replace(/^#/, ''))
  const scope = q.get('bezirk') || 'Berlin'
  const area = Object.hasOwn(model.plans, scope) ? scope : 'Berlin'
  const version = q.get('v')
  const index = new Map(model.sites.map((s) => [s.key, s.id]))
  const id = (s: string | null) =>
    s && index.has(s) ? index.get(s)! : !version && s && /^\d+$/.test(s) ? Number(s) : -1
  const budget = (key: string, fallback: number) =>
    budgets.map(String).includes(q.get(key) ?? '') ? Number(q.get(key)) : fallback
  const k = budget('k', 5),
    aK = budget('a', k),
    bK = budget('b', k)
  const pool = (n: number) => model.catalogue?.plans[n][area] ?? model.plans[area]
  const list = (q.get('orte') || '').split(',').filter(Boolean)
  const own = [...new Set(list.map(id))]
    .filter((i) => model.sites[i] && local(model.sites[i].district, area))
    .slice(0, k)
  const valid = (s: string | null, fallback: Goal): Goal =>
    [...goals, 'equity', 'robust'].includes(s ?? '') && Object.hasOwn(pool(k), s ?? '')
      ? (s as Goal)
      : fallback
  const goal = valid(q.get('ziel'), 'reach')
  const ownGoal = valid(q.get('regel'), goal)
  const plan = (s: string | null, fallback: Goal): Plan =>
    s === 'own' && own.length ? 'own' : valid(s, fallback)
  const from = plan(q.get('von'), 'reach')
  let to = plan(q.get('zu'), 'balance')
  if (to === from && (from === 'own' || (!q.has('schema') && aK === bK)))
    to = from === 'balance' ? 'reach' : 'balance'
  const mode: Mode = ['edit', 'compare', 'example'].includes(q.get('ansicht') || '')
    ? (q.get('ansicht') as Mode)
    : 'map'
  const focus = id(q.get('ort'))
  const target = id(q.get('flaeche'))
  const example = id(q.get('weg'))
  const group = q.get('gruppe') as Group
  const layers = defaultLayers(mode === 'edit' ? ownGoal : goal)
  if (q.has('ebenen')) {
    const enabled = q.get('ebenen')!.split(',')
    for (const key of layerKeys) layers[key] = enabled.includes(key)
  }
  const state: State = {
    scope: area,
    k,
    aK: from === 'own' ? k : aK,
    bK: to === 'own' ? k : bK,
    mode,
    goal,
    ownGoal,
    own,
    from,
    to,
    layers,
    focus: (mode === 'edit' ? own : mode === 'map' ? pool(k)[goal].ids : []).includes(focus)
      ? focus
      : null,
    example: model.examples.some((e) => e.id === example)
      ? example
      : (model.examples.find((e) => model.sites[e.id].name.includes('Hagenower Ring 54'))?.id ??
        model.examples[0].id),
    group: mode === 'compare' && ['same', 'lost', 'added'].includes(group) ? group : null,
    targetId: model.sites[target] && local(model.sites[target].district, area) ? target : null,
  }
  // An old link may refer to a target that no longer belongs to this plan.
  if (state.targetId !== null) {
    const covers = (g: Plan, n: number) =>
      evaluate(model, g === 'own' ? own : pool(n)[g].ids, area).areas.has(target)
    if (mode === 'compare') {
      const before = covers(from, aK),
        after = covers(to, bK)
      const kind = before && after ? 'same' : before ? 'lost' : after ? 'added' : null
      if (!kind || (state.group && state.group !== kind)) state.targetId = null
    } else if (state.focus === null || !evaluate(model, [state.focus], area).areas.has(target))
      state.targetId = null
  }
  const [x, y, z] = (q.get('blick') || '').split(',').map(Number)
  const frame: Frame | null =
    x > 12 && x < 15 && y > 51 && y < 54 && z >= 8 && z <= 18 ? { center: [x, y], zoom: z } : null
  return {
    state,
    frame,
    changed:
      (q.has('schema') && q.get('schema') !== '2') ||
      ['k', 'a', 'b'].some((key) => q.has(key) && !budgets.map(String).includes(q.get(key)!)) ||
      (q.has('von') && q.get('von') !== from) ||
      (q.has('zu') && q.get('zu') !== to) ||
      (q.has('regel') && q.get('regel') !== ownGoal) ||
      (q.has('ansicht') && q.get('ansicht') !== mode) ||
      (q.has('ziel') && q.get('ziel') !== goal) ||
      (q.has('radius') && q.get('radius') !== '300') ||
      (!!version && version !== model.version) ||
      list.length !== own.length ||
      area !== scope ||
      (q.has('ort') && state.focus === null) ||
      (q.has('flaeche') && state.targetId === null) ||
      (q.has('weg') && state.example !== example),
  }
}
export function writeLink(model: Model, s: State, frame?: Frame | null) {
  const q = new URLSearchParams()
  const key = (i: number) => model.sites[i].key
  q.set('v', model.version)
  q.set('schema', '2')
  if (s.k !== 5) q.set('k', String(s.k))
  if (s.mode === 'compare') {
    q.set('a', String(s.aK))
    q.set('b', String(s.bK))
  }
  if (s.scope !== 'Berlin') q.set('bezirk', s.scope)
  if (s.mode !== 'map') q.set('ansicht', s.mode)
  if (s.goal !== 'reach') q.set('ziel', s.goal)
  if (s.own.length || s.mode === 'edit') q.set('regel', s.ownGoal)
  if (s.own.length) q.set('orte', s.own.map(key).join(','))
  if (s.mode === 'compare') {
    q.set('von', s.from)
    q.set('zu', s.to)
    if (s.group) q.set('gruppe', s.group)
  }
  if (s.focus !== null) q.set('ort', key(s.focus))
  if (s.targetId !== null) q.set('flaeche', key(s.targetId))
  if (s.mode === 'example') q.set('weg', key(s.example))
  const defaults = defaultLayers(s.mode === 'edit' ? s.ownGoal : s.goal)
  if (layerKeys.some((k) => defaults[k] !== s.layers[k]))
    q.set('ebenen', layerKeys.filter((k) => s.layers[k]).join(','))
  if (frame)
    q.set('blick', [...frame.center.map((v) => v.toFixed(5)), frame.zoom.toFixed(2)].join(','))
  return '#' + q
}
