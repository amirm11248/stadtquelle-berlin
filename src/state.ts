import { usePreferences } from './locale'
import { useEffect, useMemo, useRef, useState, createContext, use } from 'react'
import {
  type Plan,
  type Model,
  type Mode,
  type Site,
  type Group,
  local,
  changes,
  evaluate,
  sharedGain,
  download,
  type Goal,
} from './model'
import { readLink, writeLink, defaultLayers, type State, type Frame } from './links'

export type Feedback = [string, string]
export type Popup = 'help' | 'share' | 'method' | 'goals' | 'reset' | 'metrics' | 'copy' | null
export type Sheet = 'list' | 'split' | 'map'

export function usePlanner(model: Model) {
  const copy = usePreferences()
  const [initial] = useState(() => readLink(model, location.hash))
  const [state, set] = useState(initial.state)
  const [home, setHome] = useState(() => !location.hash)
  const linked = useRef(initial)
  const [changed, warn] = useState(initial.changed)
  const frame = useRef<Frame | null>(initial.frame)
  const restore = useRef<Frame | null>(initial.frame)
  const [sheet, setSheet] = useState<Sheet>('split')
  const { scope, mode, goal, own, ownGoal, from, to, focus, example, group, targetId } = state
  const [popup, open] = useState<Popup>(null)
  const [copyIds, setCopyIds] = useState<number[]>([])
  const [pendingScope, setPendingScope] = useState(scope)
  const [past, setPast] = useState<{ own: number[]; ownGoal: Goal }[]>([])
  const [highlight, hover] = useState<number | null>(null)
  const [query, search] = useState('')
  const [feedback, say] = useState<Feedback | null>(null)
  const [reset, refit] = useState(0)
  const patch = (s: Partial<State>) => set((old) => ({ ...old, ...s }))
  const localSites = useMemo(
    () => model.sites.filter((s) => local(s.district, scope)),
    [model, scope],
  )
  const { k, aK, bK } = state
  const activeK = mode === 'compare' && to !== 'own' ? bK : k
  const pool = (n: number) => model.catalogue?.plans[n][scope] ?? model.plans[scope]
  const plans = pool(activeK)
  const idsFor = (g: Plan) => (g === 'own' ? own : plans[g].ids)
  const current: Plan = mode === 'edit' ? 'own' : mode === 'compare' ? to : goal
  const objective = current === 'own' ? ownGoal : current
  const ids = idsFor(current)
  const result = useMemo(() => evaluate(model, ids, scope), [ids, scope, model])
  const left = useMemo(
    () => evaluate(model, from === 'own' ? own : pool(aK)[from].ids, scope),
    [scope, model, from, own, aK],
  )
  const diff = useMemo(() => changes(left, result), [left, result])
  const route = model.examples.find((e) => e.id === example)!
  const target = targetId === null ? null : model.sites[targetId]
  const selectGroup = (group: Group | null) => patch({ group })
  function locate(s: Site | null) {
    patch({ targetId: s?.id ?? null })
    if (s) setSheet('split')
  }
  const clear = () => {
    hover(null)
    patch({ group: null, targetId: null })
    say(null)
  }
  const overview = () => {
    locate(null)
    refit((v) => v + 1)
  }
  const go = (mode: Mode, extra: Partial<State> = {}) => {
    setHome(false)
    clear()
    const active = mode === 'edit' && own.length ? ownGoal : (extra.goal ?? goal)
    patch({
      mode,
      aK: k,
      bK: k,
      focus: null,
      ...(mode === 'edit' && !own.length ? { ownGoal: active } : {}),
      ...(mode === 'map' || mode === 'edit'
        ? { layers: defaultLayers(active) }
        : mode === 'compare'
          ? { layers: defaultLayers('reach') }
          : {}),
      ...extra,
    })
    setSheet('split')
    search('')
  }
  function district(value: string) {
    if (value === scope) {
      if (home) go('map', { goal: 'reach' })
      return
    }
    if (own.length) {
      setPendingScope(value)
      open('reset')
      return
    }
    switchScope(value)
  }
  function switchScope(value: string) {
    go(home || mode === 'example' ? 'map' : mode, {
      scope: value,
      own: [],
      from: 'reach',
      to: 'balance',
      ...(home ? { goal: 'reach' } : {}),
    })
    setPast([])
    search('')
    open(null)
  }
  function compare() {
    const a = mode === 'edit' && own.length ? 'own' : goal
    go('compare', {
      from: a,
      to: a === 'own' ? ownGoal : a === 'reach' ? 'balance' : 'reach',
    })
  }
  function update(next: number[], text: Feedback, rule = ownGoal) {
    clear()
    setPast((p) => [...p.slice(-39), { own, ownGoal }])
    patch({
      own: next,
      ownGoal: rule,
      mode: 'edit',
      focus: null,
      ...(mode !== 'edit' ? { layers: defaultLayers(rule) } : {}),
    })
    say(text)
    if (focus !== null || mode !== 'edit') setSheet('split')
    else if (next.length === k && sheet === 'map') setSheet('split')
  }
  function copySelection(next: number[], text: Feedback) {
    if (own.length && mode !== 'edit') {
      setCopyIds(next)
      open('copy')
    } else update(next, text, objective)
  }
  function add(id: number) {
    if (
      own.length >= k ||
      own.includes(id) ||
      !model.sites[id] ||
      !local(model.sites[id].district, scope)
    )
      return
    const next = [...own, id]
    const after = evaluate(model, next, scope)
    const inc = after.total - result.total,
      overlap = sharedGain(evaluate(model, [id], scope), after, result, ownGoal)
    const people = after.people - result.people
    const hot = after.warm - result.warm
    const gain =
      ownGoal === 'homes'
        ? people.toLocaleString('de-DE') + ' Menschen'
        : ownGoal === 'heat'
          ? hot + ' warm'
          : inc + ' neu'
    const extra =
      ownGoal === 'homes'
        ? people.toLocaleString('en-GB') + (people === 1 ? ' resident' : ' residents')
        : ownGoal === 'heat'
          ? hot + (hot === 1 ? ' hot area' : ' hot areas')
          : inc + ' new'
    update(next, [
      '+' +
        gain +
        (overlap ? ' · ' + overlap + ' doppelt' : '') +
        ' · ' +
        (k - next.length) +
        ' frei',
      '+' +
        extra +
        (overlap ? ' · ' + overlap + ' already covered' : '') +
        ' · ' +
        (k - next.length) +
        ' left',
    ])
    search('')
  }
  function undo() {
    const last = past.at(-1)
    if (!last) return
    clear()
    patch({
      ...last,
      focus: null,
      ...(ownGoal !== last.ownGoal ? { layers: defaultLayers(last.ownGoal) } : {}),
    })
    setPast((p) => p.slice(0, -1))
    say(['Letzte Änderung rückgängig gemacht.', 'Last change undone.'])
  }
  useEffect(() => {
    const sync = () => {
      const next = readLink(model, location.hash)
      setHome(!location.hash)
      linked.current = next
      frame.current = restore.current = next.frame
      set(next.state)
      warn(next.changed)
      refit((v) => v + 1)
      setPast([])
      search('')
      say(null)
      open(null)
      hover(null)
      setSheet('split')
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [model])
  useEffect(() => {
    // Keep an explicitly shared view on reload, until the visitor changes the selection.
    const savedView = state === linked.current.state ? linked.current.frame : null
    history.replaceState(
      null,
      '',
      location.pathname + location.search + (home ? '' : writeLink(model, state, savedView)),
    )
  }, [state, model, home])
  return {
    model,
    ...state,
    ...copy,
    home,
    setHome,
    plans,
    activeK,
    changeK: (n: number) => {
      if (
        own.length > n &&
        !window.confirm(
          copy.t('Auswahl auf ' + n + ' Orte kürzen?', 'Trim your selection to ' + n + ' sites?'),
        )
      )
        return
      clear()
      setPast([])
      patch({ k: n, aK: n, bK: n, own: own.slice(0, n), focus: null })
    },
    current,
    objective,
    popup,
    open,
    patch,
    localSites,
    result,
    left,
    diff,
    route,
    ids,
    idsFor,
    highlight,
    hover,
    group,
    selectGroup,
    target,
    locate,
    query,
    search,
    message: feedback ? copy.t(...feedback) : null,
    say,
    overview,
    reset,
    canUndo: !!past.length,
    undo,
    update,
    add,
    go,
    district,
    switchScope,
    pendingScope,
    copySelection,
    copyIds,
    compare,
    sheet,
    setSheet,
    frame,
    restore,
    changed,
    warn,
    siteLink: (focus: number) =>
      writeLink(model, {
        ...state,
        mode: current === 'own' ? 'edit' : 'map',
        goal: objective,
        k: activeK,
        own: current === 'own' ? own : [],
        focus,
        group: null,
        targetId: null,
        layers: defaultLayers(objective),
      }),
    sharedUrl: () =>
      location.href.split('#')[0] + (home ? '' : writeLink(model, state, frame.current)),
    inspect: (id: number | null) => {
      clear()
      patch({ focus: id })
      setSheet('split')
    },
    save: () => download(model, ids, scope, current, objective, copy.en, copy.names, activeK),
  }
}
export type Planner = ReturnType<typeof usePlanner>
export const Context = createContext<Planner | null>(null)
export const usePlan = () => use(Context)!
