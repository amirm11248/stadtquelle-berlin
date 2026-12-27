import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowLeftRight,
  ChevronRight,
  Download,
  Info,
  MapPinPlus,
  Plus,
  Search,
  Undo2,
  X,
  ChevronDown,
  ArrowRight,
  LocateFixed,
  RefreshCcw,
} from 'lucide-react'
import { usePlan } from './state'
import { magneticHover } from './lib/magnetic-hover'
import { Berlin } from './Ink'
import { SlidingTabs } from './components/ui/sliding-tabs'
import { Button as Action } from '@astryxdesign/core/Button'
import { Button } from './components/ui/button'
import { defaultLayers } from './links'
import {
  evaluate,
  detourMeters,
  walkLabel,
  goals,
  budgets,
  hot,
  isNew,
  type Goal,
  pretty,
  replacements,
  type Group,
  type Plan,
  type Result,
} from './model'

function Back({ label, onClick }: { label?: string; onClick: () => void }) {
  const { t } = usePlan()
  return (
    <button className="back" onClick={onClick}>
      <ArrowLeft />
      {label ?? t(t('Zur Karte', 'Back to map'), 'Back to map')}
    </button>
  )
}
function Save() {
  const p = usePlan(),
    { t } = p
  return (
    <button
      className="icon"
      aria-label={t('Prüfliste als CSV herunterladen', 'Download checklist as CSV')}
      title={t('Prüfliste als CSV herunterladen', 'Download checklist as CSV')}
      onClick={p.save}
      disabled={!p.ids.length}
    >
      <Download />
    </button>
  )
}
const goalsText = {
  equity: [
    'Mindestens 80 % der maximalen Reichweite. Vorrang für Flächen in Quartieren mit niedrigem oder sehr niedrigem Status (MSS 2025).',
    'At least 80% of maximum reach. Priority for areas in low or very low status neighbourhoods (MSS 2025).',
  ],
  robust: [
    'Mindestens 80 % der maximalen Reichweite. Möglichst viele neue Flächen schon bis 280 m. Bestand unverändert bei 300 m.',
    'At least 80% of maximum reach. Maximise new areas within 280 m, keeping existing coverage fixed at 300 m.',
  ],
  reach: [
    'Wo bekommen die meisten Spielflächen einen Brunnen in der Nähe?',
    'Which sites put the most play areas within reach?',
  ],
  balance: [
    'Welche Orte helfen vielen Spielflächen, besonders den warmen?',
    'Which sites serve many play areas, especially hot ones?',
  ],
  heat: [
    'Wo erreichen wir die meisten warmen Spielflächen?',
    'Which sites serve the most heat-exposed play areas?',
  ],
  homes: ['Wo profitieren die meisten Anwohner?', 'Where would the most residents benefit?'],
} as const
function useBaseline() {
  const p = usePlan()
  return useMemo(() => {
    const sites = p.localSites,
      areas = sites.filter((s) => !isNew(s.walk)).length
    const sum = (r: Record<string, number>) =>
      p.scope === 'Berlin' ? Object.values(r).reduce((a, b) => a + b, 0) : (r[p.scope] ?? 0)
    if (p.objective === 'homes')
      return {
        base: sum(p.model.existing),
        total: sum(p.model.population),
        gain: p.result.people,
        unit: p.t('Menschen', 'people'),
      }
    if (p.objective === 'heat')
      return {
        base: sites.filter((s) => hot(s) && !isNew(s.walk)).length,
        total: sites.filter(hot).length,
        gain: p.result.warm,
        unit: p.t('warmen Flächen', 'hot play areas'),
      }
    return {
      base: areas,
      total: sites.length,
      gain: p.result.total,
      unit: p.t('Spielflächen', 'play areas'),
    }
  }, [p.localSites, p.scope, p.model, p.objective, p.result, p.t])
}
function Metrics() {
  const {
    activeK,
    result: r,
    open,
    objective,
    current,
    scope,
    t,
    percent,
    number,
    approx,
  } = usePlan()
  const { base, total, gain, unit } = useBaseline()
  const metrics = [
    { id: 'reach', value: '+' + r.total, label: t('Spielflächen', 'Play areas') },
    { id: 'heat', value: String(r.warm), label: t('Davon warm', 'Hot areas') },
    { id: 'homes', value: approx(r.people), label: t('Menschen ca.', 'People (est.)') },
  ]
  if (objective === 'homes') metrics.unshift(metrics.pop()!)
  if (objective === 'heat') {
    metrics[1] = { id: 'heat', value: '+' + r.warm, label: t('Warme Flächen', 'Hot areas') }
    metrics[0].label = t('Alle neuen', 'All new areas')
    metrics.unshift(metrics.splice(1, 1)[0])
  }
  return (
    <button
      className="metrics"
      onClick={() => open('metrics')}
      title={t('Weggrenzen und Berechnung ansehen', 'See walking distances and calculations')}
    >
      {(objective === 'equity' || objective === 'robust') && (
        <span className="priority">
          {objective === 'equity'
            ? r.E + t(' im priorisierten Quartier', ' in priority neighbourhoods')
            : r.Q + ' ≤ 280 m'}{' '}
          · {r.total > 0 ? percent(objective === 'equity' ? r.E : r.Q, r.total) : '–'}
        </span>
      )}
      <span className="metricValues">
        {metrics.map(({ id, value, label }) => (
          <span key={id} className="metricValue">
            <strong>{value}</strong>
            <span>{label}</span>
          </span>
        ))}
      </span>
      {total > 0 && (
        <span className="coverage" aria-hidden>
          <span style={{ width: (base / total) * 100 + '%' }} />
          <span style={{ width: (gain / total) * 100 + '%' }} />
        </span>
      )}
      <span className="metricFoot">
        <span title={number(base) + t(' von ', ' of ') + number(total) + ' ' + unit}>
          {percent(base, total)} → <b>{percent(base + gain, total)}</b>
          {r.missing > 0 && objective !== 'homes'
            ? ' · ' + r.missing + t(' ohne Klimawert', ' unrated')
            : ''}
        </span>
        <span className="dataLink">
          <span>
            Details
            {activeK === 5 && current === 'reach' && scope === 'Berlin' && (
              <span className="variantLabel"> {t('& Varianten', '& options')}</span>
            )}
          </span>{' '}
          <Info />
        </span>
      </span>
    </button>
  )
}
function GoalPicker({ editing = false }: { editing?: boolean }) {
  const p = usePlan(),
    { names, t } = p
  return (
    <>
      <label className="budget">
        {t('Anzahl neuer Brunnen', 'Number of new fountains')}
        <select value={p.k} onChange={(e) => p.changeK(+e.target.value)}>
          {budgets.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <SlidingTabs
        label={t('Planungsziel', 'Planning goal')}
        items={goals.map((value) => ({ value, label: names[value] }))}
        value={p.objective}
        onValueChange={(g) => {
          if (editing) {
            p.patch({ ownGoal: g, layers: defaultLayers(g) })
            p.say(null)
          } else p.go('map', { goal: g })
        }}
      />
      <div className="policy">
        {(['equity', 'robust'] as const).map((g) => (
          <button
            key={g}
            aria-pressed={p.objective === g}
            onClick={() =>
              editing ? p.patch({ ownGoal: g, layers: defaultLayers(g) }) : p.go('map', { goal: g })
            }
          >
            {names[g]}
          </button>
        ))}
      </div>
    </>
  )
}
function countFor(r: Result, g: Goal) {
  return g === 'homes' ? r.people : g === 'heat' ? r.warm : r.total
}
function Locations({ edit = false }: { edit?: boolean }) {
  const p = usePlan(),
    { number, t, unit, en } = p
  return (
    <ol className="locations">
      {p.ids.map((id, i) => {
        const site = p.model.sites[id],
          before = evaluate(p.model, p.ids.slice(0, i), p.scope),
          after = evaluate(p.model, p.ids.slice(0, i + 1), p.scope)
        const inc = countFor(after, p.objective) - countFor(before, p.objective)
        return (
          <li
            key={id}
            onMouseEnter={() => p.hover(id)}
            onMouseLeave={() => p.hover(null)}
            className={p.highlight === id ? 'lit' : ''}
          >
            <button
              onClick={() => p.inspect(id)}
              className="location"
              onFocus={() => p.hover(id)}
              onBlur={() => p.hover(null)}
              title={site.name}
            >
              <span className="locationNumber" {...magneticHover}>
                <b>{i + 1}</b>
              </span>
              <span>
                <strong>{pretty(site)}</strong>
                <small>{p.scope === 'Berlin' ? site.district : site.area}</small>
              </span>
              <em
                title={
                  unit(p.objective) + t(' zusätzlich in dieser Reihenfolge', ' added in this order')
                }
              >
                +{number(inc)}
                <span className="sr-only">
                  {' '}
                  {unit(p.objective)} {t('je Schritt', 'per step')}
                </span>
              </em>
              <ChevronRight />
            </button>
            {edit && (
              <button
                className="icon"
                aria-label={en ? 'Remove ' + pretty(site) : pretty(site) + ' entfernen'}
                onClick={() =>
                  p.update(
                    p.own.filter((j) => j !== id),
                    ['Standort entfernt.', 'Site removed.'],
                  )
                }
              >
                <X />
              </button>
            )}
          </li>
        )
      })}
    </ol>
  )
}
function Overview() {
  const p = usePlan(),
    { approx, number, t, unit } = p
  const { base, total, unit: what } = useBaseline()
  return (
    <>
      <div className="intro">
        <h1>
          {p.k === 5
            ? t('Fünf Brunnen', 'Five fountains')
            : p.k + t(' Brunnen', p.k === 1 ? ' fountain' : ' fountains')}{' '}
          <br />
          {p.scope === 'Berlin' ? t('für Berlin', 'for Berlin') : t('im Bezirk', 'in district')}
        </h1>
        <Berlin />
      </div>
      <p className="sub">
        {p.objective === 'homes'
          ? t(
              `Im Sommermodell wohnen rund ${approx(base)} Menschen höchstens 300 Meter zu Fuß von einem Brunnen entfernt.`,
              `In the summer model, about ${approx(base)} residents live within a 300-metre walk of a fountain.`,
            )
          : t(
              `Im Sommermodell erreichen ${number(base)} von ${number(total)} ${what} einen Brunnen in 300 m Fußweg.`,
              `In the summer model, ${number(base)} of ${number(total)} ${what} are within a 300-metre walk of a fountain.`,
            )}{' '}
        {t('Wähle ein Planungsziel.', 'Choose a planning goal.')}
      </p>
      <GoalPicker />
      <p className="goalText">{t(goalsText[p.goal][0], goalsText[p.goal][1])}</p>
      <Metrics />
      <div className="row listTitle">
        <h2>{p.ids.length + ' / ' + p.k + t(' Standorte', ' sites')}</h2>
        <span className="contribution">
          {unit(p.objective)} {t('je Schritt', 'per step')}
        </span>
        <Save />
      </div>
      <Locations />
      <div className="footer">
        <Action
          variant="primary"
          size="lg"
          width="100%"
          icon={<MapPinPlus size={19} />}
          onClick={() => p.go('edit')}
          aria-label={
            p.own.length
              ? t('Meine Auswahl (', 'My plan (') + p.own.length + '/' + p.k + ')'
              : t('Eigene Standorte wählen', 'Choose your own sites')
          }
          label={
            p.own.length
              ? t('Meine Auswahl (', 'My plan (') + p.own.length + '/' + p.k + ')'
              : t('Eigene Standorte wählen', 'Choose your own sites')
          }
        />
      </div>
    </>
  )
}
function Detail() {
  const p = usePlan(),
    id = p.focus!,
    s = p.model.sites[id],
    { t, en, number, names, unit, climate } = p,
    isEdit = p.mode === 'edit'
  const own = evaluate(p.model, [id], p.scope)
  const rest = evaluate(
    p.model,
    p.ids.filter((k) => k !== id),
    p.scope,
  )
  const inc = p.result.total - rest.total
  const alt = useMemo(
    () =>
      replacements(p.model, p.ids, id, p.scope, p.objective === 'homes').filter((site) => {
        if (!['equity', 'robust'].includes(p.objective)) return true
        const next = evaluate(
          p.model,
          p.ids.map((j) => (j === id ? site.id : j)),
          p.scope,
        )
        return p.objective === 'robust'
          ? next.Q >= p.result.Q
          : next.E >= p.result.E && (p.scope !== 'Berlin' || next.U >= p.result.U)
      }),
    [p.model, p.ids, id, p.scope, p.objective],
  )
  const [limit, more] = useState(5)
  const people = p.result.people - rest.people
  const plus = countFor(p.result, p.objective) - countFor(rest, p.objective)
  return (
    <>
      <div className="row">
        <Back
          label={isEdit ? t('Meine Auswahl', 'My plan') : t('Alle Standorte', 'All sites')}
          onClick={() => p.inspect(null)}
        />
        <Save />
      </div>
      <h1 className="smallTitle">{pretty(s)}</h1>
      <p className="sub">
        {s.area} · {s.district}
      </p>
      <details className="proof">
        <summary>{t('Rechnerische Prüfung & Luftbild', 'Calculation & aerial evidence')}</summary>
        <p>
          {t('Unabhängig nachgerechnet', 'Independently recomputed')} · 18.12.2026 · {s.tap[1]},{' '}
          {s.tap[0]} · {s.tapDistrict} · {s.gap} m {t('Anbindung', 'connector')}.
        </p>
        <p>
          {own.E} / {own.total} {t('im priorisierten Quartier', 'in priority neighbourhoods')} ·{' '}
          {own.total - own.Q} {t('knapp über 280 m', 'over 280 m')}.
        </p>
        {p.model.windows?.includes(id) ? (
          <a href={'./evidence/aerial/index.html#p' + id}>
            {t('Luftbild 2025 öffnen', 'Open 2025 aerial')}
          </a>
        ) : (
          t('Kein Bildurteil', 'No aerial assessment')
        )}
        <p>
          {t(
            'Offen bleiben Eingang, Barrierefreiheit, Eigentum, Genehmigung, Wasser, Abfluss und Wartung.',
            'Entrance, accessibility, ownership, permits, water, drainage and maintenance remain open.',
          )}
        </p>
      </details>
      <div className="readout">
        <span className="digits">{'+' + number(plus)}</span>
        <strong>
          {p.objective === 'reach' || p.objective === 'balance'
            ? t('Spielflächen', 'Play areas')
            : unit(p.objective)}{' '}
          {t('nur durch diesen Standort', 'served only by this site')}
        </strong>
      </div>
      {en ? (
        <>
          <p>
            On its own, this site would serve {own.total} new{' '}
            {own.total === 1 ? 'play area' : 'play areas'}.{' '}
            {own.total > inc ? (
              <>
                {own.total - inc} {own.total - inc === 1 ? 'is' : 'are'} also within reach of
                another proposed fountain.
              </>
            ) : own.total === 0 ? (
              ''
            ) : own.total === 1 ? (
              'No other proposal covers this play area.'
            ) : (
              'No other proposal covers these play areas.'
            )}
          </p>
          {own.people > people && (
            <p>
              Census cells with {number(own.people - people)} residents are also covered by another
              chosen fountain. These residents count once.
            </p>
          )}
          <p>
            {people > 0 || inc > 0 ? (
              <>
                Removing this fountain would take{' '}
                {inc > 0 && (
                  <>
                    {inc} {inc === 1 ? 'play area' : 'play areas'}
                  </>
                )}
                {inc > 0 && people > 0 ? ' and ' : ''}
                {people > 0 && (
                  <>
                    census cells with {number(people)} {people === 1 ? 'resident' : 'residents'}
                  </>
                )}{' '}
                out of reach.
              </>
            ) : (
              'Removing this fountain would leave coverage unchanged for both play areas and residents.'
            )}
          </p>
        </>
      ) : (
        <>
          <p>
            Allein erreicht dieser Punkt {own.total} neue {own.total === 1 ? 'Fläche' : 'Flächen'}.{' '}
            {own.total - inc > 0 ? (
              <>
                Davon {own.total - inc === 1 ? 'liegt' : 'liegen'} {own.total - inc} auch in
                Reichweite eines anderen Vorschlags.
              </>
            ) : (
              'Keine dieser Spielflächen wird von einem anderen Vorschlag erreicht.'
            )}
          </p>
          {own.people > people && (
            <p>
              In Wohnzellen mit {number(own.people - people)} Menschen ist auch ein anderer
              gewählter Brunnen in Reichweite. Diese Menschen zählen nur einmal.
            </p>
          )}
          {people > 0 || inc > 0 ? (
            <p>
              Ohne diesen Brunnen entfällt der zusätzliche Zugang für{' '}
              {inc > 0 && (
                <>
                  {inc} {inc === 1 ? 'Fläche' : 'Flächen'}
                </>
              )}
              {inc > 0 && people > 0 && ' und '}
              {people > 0 && (
                <>
                  Wohnzellen mit {number(people)} {t('Menschen', 'people')}
                </>
              )}
              .
            </p>
          ) : (
            <p>Ohne diesen Brunnen bleibt die Reichweite bei Spielflächen und Wohnzellen gleich.</p>
          )}
        </>
      )}
      {s.tapDistrict !== s.district && (
        <p className="notice">
          {en ? (
            <>
              The play area is in {s.district}. The proposed fountain is in {s.tapDistrict}.
            </>
          ) : (
            <>
              Die Fläche gehört zu {s.district}. Der vorgeschlagene Brunnen liegt im Bezirk{' '}
              {s.tapDistrict}.
            </>
          )}
        </p>
      )}
      <h2>{t('Erreichbare neue Flächen', 'Newly served play areas')}</h2>
      {!own.total && (
        <p>{t('Hier kommt keine Spielfläche hinzu.', 'This site adds no play areas.')}</p>
      )}
      {s.reach
        .filter(([j]) => own.areas.has(j))
        .map(([j, d]) => (
          <button
            key={j}
            aria-pressed={p.target?.id === j}
            className="plainRow"
            onClick={() => p.locate(p.target?.id === j ? null : p.model.sites[j])}
          >
            <span>
              {p.model.sites[j].name}
              <small>{climate(p.model.sites[j])}</small>
            </span>
            <strong>{walkLabel(d)} m</strong>
          </button>
        ))}
      <details>
        <summary>{t('Prüfpunkt und Zugang', 'Location and access')}</summary>
        <p>
          {s.name} · ID {s.id}
        </p>
        <p>
          {s.tap[1]}° N, {s.tap[0]}° {t('O', 'E')}
        </p>
        <p>
          {en ? (
            <>
              The proposed site is on a footpath, {number(s.gap)} m from the point representing the
              play area. Access, closures, pipes, drainage and operation need to be checked on site.
            </>
          ) : (
            <>
              Der Prüfpunkt liegt auf dem Fußweg, {number(s.gap)} m vom Modellpunkt der Fläche
              entfernt. Zugang, Sperren, Leitungen, Entwässerung und Betrieb müssen vor Ort geprüft
              werden.
            </>
          )}
        </p>
      </details>
      {p.ids.length > 0 && (
        <details>
          <summary>
            {alt.length}{' '}
            {alt.length === 1 ? t('Alternative', 'alternative') : t('Alternativen', 'alternatives')}{' '}
            · {names[p.objective]}
          </summary>
          <p>
            {en ? (
              <>
                Each alternative is at least 100 m away. Other sites stay fixed. A replacement must
                serve at least as many new play areas and{' '}
                {p.objective === 'homes' ? 'residents' : 'known hot play areas'}.
              </>
            ) : (
              <>
                Mindestens 100 m entfernt. Die übrigen Punkte bleiben fest. Die Zahl neuer Flächen
                und{' '}
                {p.objective === 'homes'
                  ? 'die Wohnbevölkerung'
                  : 'die Zahl bekannter warmer Flächen'}{' '}
                dürfen nicht sinken.
              </>
            )}
          </p>
          {alt.slice(0, limit).map((a) => {
            const next = evaluate(
              p.model,
              p.ids.map((j) => (j === id ? a.id : j)),
              p.scope,
            )
            const diff = next.people - p.result.people
            return (
              <button
                key={a.id}
                className="plainRow"
                onClick={() =>
                  p.copySelection(
                    p.ids.map((j) => (j === id ? a.id : j)),
                    [
                      'Alternative als eigene Auswahl übernommen.',
                      'Alternative added to your plan.',
                    ],
                  )
                }
              >
                <span>
                  {a.name}
                  <small>
                    {a.tapDistrict} · {next.total} {t('Flächen', 'areas')}, {next.warm}{' '}
                    {t('warm', 'hot')} · {number(next.people)} {t('Menschen', 'people')} (
                    {diff > 0 ? '+' : ''}
                    {number(diff)})
                  </small>
                  <small>{t('Als eigene Auswahl übernehmen', 'Use this plan')}</small>
                </span>
                <RefreshCcw />
              </button>
            )
          })}
          {alt.length > limit && (
            <button className="link" onClick={() => more(limit + 10)}>
              {t('Mehr Alternativen', 'More alternatives')}
            </button>
          )}
        </details>
      )}
      <Button
        className="primary"
        onClick={() =>
          isEdit
            ? p.update(
                p.own.filter((j) => j !== id),
                ['Standort entfernt.', 'Site removed.'],
              )
            : p.copySelection(p.ids, [
                'Vorschlag übernommen. Entferne einen Ort, um ihn zu ersetzen.',
                'Plan copied. Remove a site to replace it.',
              ])
        }
      >
        {isEdit
          ? t('Aus Auswahl entfernen', 'Remove from my plan')
          : t('Vorschlag bearbeiten', 'Edit this plan')}
      </Button>
    </>
  )
}
function searchTerm(value: string) {
  return value
    .toLocaleLowerCase('de')
    .replaceAll('ß', 'ss')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}
function Edit() {
  const p = usePlan(),
    { t, number, unit, en } = p
  const [limit, more] = useState(24)
  const matching = useMemo(
    () =>
      p.localSites
        .filter(
          (s) =>
            !p.own.includes(s.id) &&
            searchTerm(
              [s.name, pretty(s), s.district, s.area, s.key, 'Nr. ' + s.id, 'No. ' + s.id].join(
                ' ',
              ),
            ).includes(searchTerm(p.query)),
        )
        .map((site) => {
          const next = evaluate(p.model, [...p.own, site.id], p.scope)
          return {
            site,
            delta: countFor(next, p.objective) - countFor(p.result, p.objective),
            people: next.people - p.result.people,
          }
        })
        .sort((a, b) => b.delta - a.delta || a.site.name.localeCompare(b.site.name, 'de')),
    [p.model, p.localSites, p.own, p.query, p.result, p.scope, p.objective],
  )
  return (
    <>
      <div className="row">
        <Back label={t('Zum Vorschlag', 'Back to proposal')} onClick={() => p.go('map')} />
        <div className="flex">
          <button
            aria-label={t('Rückgängig', 'Undo')}
            title={t('Rückgängig', 'Undo')}
            className="icon"
            disabled={!p.canUndo}
            onClick={p.undo}
          >
            <Undo2 />
          </button>
          <Save />
        </div>
      </div>
      <h1 className="smallTitle">
        {t('Meine Auswahl', 'My plan')}{' '}
        <span>
          {p.own.length}/{p.k}
        </span>
      </h1>
      <p className="sub">
        {p.own.length < p.k
          ? t(
              'Tippe auf einen Punkt auf der Karte oder suche in der Liste.',
              'Tap a point on the map or search the list for a site.',
            )
          : t(
              'Alle Plätze sind belegt. Vergleiche jetzt die Pläne.',
              'All slots are filled. Compare your plan with the others.',
            )}
      </p>
      <GoalPicker editing />
      <Metrics />
      <div className="status" role="status">
        {p.message ||
          t('Jede neu erreichte Fläche zählt einmal.', 'Each newly served play area counts once.')}
      </div>
      <Locations edit />
      {p.own.length > 0 && (
        <div className={'row gap-3' + (p.own.length === p.k ? ' completePlan' : '')}>
          <Button className="primary grow" onClick={p.compare}>
            <ArrowLeftRight />
            {t('Vergleichen', 'Compare plans')}
          </Button>
          <button
            className="link"
            onClick={() => p.update([], ['Auswahl geleert.', 'Plan cleared.'])}
          >
            {t('Leeren', 'Clear')}
          </button>
        </div>
      )}
      {p.own.length < p.k && (
        <>
          <label className="search">
            <Search />
            <input
              placeholder={t(
                'Ort, Straße oder Kiez suchen …',
                'Search for a place, street or neighbourhood …',
              )}
              aria-label={t('Standort suchen', 'Search sites')}
              onFocus={() => p.setSheet('list')}
              type="search"
              value={p.query}
              onChange={(e) => {
                p.search(e.target.value)
                more(24)
              }}
            />
          </label>
          <div className="row">
            <h2>
              {number(matching.length)}{' '}
              {matching.length === 1 ? t('Standort', 'site') : t('Standorte', 'sites')}
            </h2>
            <span className="hint">
              {en ? 'Extra ' + unit(p.objective).toLowerCase() : unit(p.objective) + ' zusätzlich'}
            </span>
          </div>
          {!matching.length && (
            <p>
              {en ? (
                <>No matches in {p.scope}. Try a shorter name.</>
              ) : (
                <>Kein Treffer in {p.scope}. Versuche einen kürzeren Namen.</>
              )}
            </p>
          )}
          {matching.slice(0, limit).map(({ site, delta, people }) => (
            <button
              className="plainRow add"
              key={site.id}
              onMouseEnter={() => p.hover(site.id)}
              onFocus={() => p.hover(site.id)}
              onBlur={() => p.hover(null)}
              onMouseLeave={() => p.hover(null)}
              onClick={() => p.add(site.id)}
            >
              <span>
                {site.name}
                <small>
                  {site.area} · {t('Nr.', 'No.')} {site.id}{' '}
                  {p.objective !== 'homes' && (
                    <>
                      · {number(people)} {t('Menschen', 'people')}
                    </>
                  )}
                </small>
              </span>
              <strong>+{number(delta)}</strong>
              <Plus />
            </button>
          ))}
          {matching.length > limit && (
            <button className="link" onClick={() => more(limit + 40)}>
              {t('Weitere Orte anzeigen', 'Show more sites')}
            </button>
          )}
        </>
      )}
    </>
  )
}
function Choice({ side, r }: { side: 'from' | 'to'; r: Result }) {
  const p = usePlan(),
    { t, names, approx } = p
  return (
    <div className="choice">
      <label>
        {names[p[side]]}
        <ChevronDown />
        <select
          aria-label={
            side === 'from' ? t('Ausgangsplan', 'First plan') : t('Vergleichsplan', 'Second plan')
          }
          value={p[side]}
          onChange={(e) => {
            const next = e.target.value as Plan
            p.selectGroup(null)
            p.locate(null)
            p.patch({
              [side]: next,
              ...(next === 'own' ? { [side === 'from' ? 'aK' : 'bK']: p.k } : {}),
            })
          }}
        >
          {[
            ...goals,
            'equity' as const,
            'robust' as const,
            ...(p.own.length ? ['own' as const] : []),
          ].map((g) => (
            <option
              key={g}
              value={g}
              disabled={g === p[side === 'from' ? 'to' : 'from'] && (g === 'own' || p.aK === p.bK)}
            >
              {names[g]}
            </option>
          ))}
        </select>
      </label>
      <select
        className="compareK"
        aria-label={t('Brunnen', 'Fountains') + (side === 'from' ? ' A' : ' B')}
        disabled={p[side] === 'own'}
        value={side === 'from' ? p.aK : p.bK}
        onChange={(e) =>
          p.patch({ [side === 'from' ? 'aK' : 'bK']: +e.target.value, group: null, targetId: null })
        }
      >
        {budgets.map((n) => (
          <option key={n} value={n}>
            {n} {t('Brunnen', n === 1 ? 'site' : 'sites')}
          </option>
        ))}
      </select>
      <p>
        {t('Genutzt', 'Used')} ·{' '}
        {p[side] === 'own'
          ? p.own.length
          : p.model.catalogue!.plans[side === 'from' ? p.aK : p.bK][p.scope][p[side] as Goal].ids
              .length}
      </p>
      <span className="digits">{'+' + r.total}</span>
      <p>{r.total === 1 ? t('Spielfläche', 'play area') : t('Spielflächen', 'play areas')}</p>
      <p>
        {r.warm} {t('warm', 'hot')}
        {r.missing > 0 && (
          <>
            {' '}
            · {r.missing} {t('unklar', 'unknown')}
          </>
        )}
      </p>
      <p>
        ≈ {approx(r.people)} {t('Menschen', 'people')}
      </p>
    </div>
  )
}
function Compare() {
  const p = usePlan(),
    { t, en, names, number, areaName, changeNames, climate } = p
  const diff = p.diff,
    partial = [p.from, p.to].includes('own') && p.own.length < p.k
  const sum = p.result.total - p.left.total
  const delta = p.result.warm - p.left.warm
  const describe = (n: number, singular: string, plural: string) =>
    n === 0
      ? 'gleich viele ' + plural
      : number(Math.abs(n)) +
        ' ' +
        (Math.abs(n) === 1 ? singular : plural) +
        (n > 0 ? ' mehr' : ' weniger')
  const describeEn = (n: number, singular: string, plural: string) =>
    n === 0
      ? 'the same number of ' + plural
      : number(Math.abs(n)) +
        (n > 0 ? ' more ' : ' fewer ') +
        (Math.abs(n) === 1 ? singular : plural)
  const headline = describe(sum, 'Spielfläche', 'Spielflächen')
  const insight = describe(delta, 'warme Fläche', 'warme Flächen')
  const people = describe(p.result.people - p.left.people, 'Person', 'Menschen')
  const order: Group[] = ['same', 'lost', 'added']
  const shown = p.group ? [p.group] : order
  const switched = diff.lost.length + diff.added.length
  return (
    <>
      <Back
        label={
          p.from === 'own' ? t('Zur Auswahl', 'Back to my plan') : t('Zur Karte', 'Back to map')
        }
        onClick={() =>
          p.from === 'own'
            ? p.go('edit')
            : p.go('map', { goal: p.from, k: p.own.length > p.aK ? p.k : p.aK })
        }
      />
      <h1 className="smallTitle">
        {partial
          ? t('Pläne vergleichen', 'Compare plans')
          : switched
            ? switched === 1
              ? t(
                  'Eine Spielfläche liegt nur in einem Plan nah am Brunnen.',
                  'Access changes for one play area.',
                )
              : en
                ? switched + ' play areas are close to a fountain in only one plan.'
                : switched + ' Spielflächen liegen nur in einem der beiden Pläne nah am Brunnen.'
            : t('Dieselben Flächen in beiden Plänen.', 'Both plans serve the same play areas.')}
      </h1>
      <p className="sub">
        {areaName(p.scope)} ·{' '}
        {t('Bis zu 300 m Fußweg zum Brunnen', 'Up to a 300 m walk to a fountain')}
      </p>
      {p.aK !== p.bK && (
        <p role="status">
          <strong>
            {t('Unterschiedliche Anzahl neuer Brunnen', 'Different numbers of fountains')} · {p.aK}{' '}
            / {p.bK}
          </strong>
        </p>
      )}
      <div className="comparison">
        <Choice side="from" r={p.left} />
        <button
          className="icon"
          aria-label={t('Pläne tauschen', 'Swap plans')}
          onClick={() => {
            p.selectGroup(null)
            p.locate(null)
            p.patch({ from: p.to, to: p.from, aK: p.bK, bK: p.aK })
          }}
        >
          <ArrowLeftRight />
        </button>
        <Choice side="to" r={p.result} />
      </div>
      <p>
        {t(
          'Neue Flächen in Quartieren mit niedrigem oder sehr niedrigem Status',
          'New areas in low or very low status neighbourhoods',
        )}{' '}
        (MSS 2025) · {p.left.E} → {p.result.E} ({t('unbekannt', 'unknown')} {p.left.unknown} →{' '}
        {p.result.unknown}). {t('Von allen neuen Flächen', 'Of all new areas')} ≤ 280 m · {p.left.Q}{' '}
        → {p.result.Q}.
      </p>
      {partial ? (
        <p>
          {en ? (
            <>
              You’ve chosen {p.own.length} of {p.k} sites. Choose {p.k - p.own.length} more for a
              fair comparison.
            </>
          ) : (
            <>
              Du hast erst {p.own.length} von {p.k} Orten gewählt. Für einen fairen Vergleich fehlen
              noch {p.k - p.own.length}.
            </>
          )}
        </p>
      ) : (
        <div className="analysis" role="status" key={p.from + p.to}>
          {en ? (
            <>
              <p>
                The second plan serves {describeEn(sum, 'play area', 'play areas')}
                {sum * delta < 0 ? ', but ' : ' and '}
                {describeEn(delta, 'hot area', 'hot areas')}.
              </p>
              <p>
                It puts a fountain within reach of{' '}
                {describeEn(p.result.people - p.left.people, 'resident', 'residents')}.
              </p>
            </>
          ) : (
            <>
              <p>
                Der zweite Plan erreicht {headline}
                {sum * delta < 0 ? ', aber ' : ' und '}
                {insight}.
              </p>
              <p>Mit dem zweiten Plan hätten {people} einen Brunnen in der Nähe.</p>
            </>
          )}
        </div>
      )}
      <div className="switches">
        {order.map((g) => (
          <button
            key={g}
            aria-pressed={p.group === g}
            onClick={() => {
              p.selectGroup(g === p.group ? null : g)
              p.overview()
            }}
          >
            <strong className={g}>
              {g === 'lost' ? '−' : g === 'added' ? '+' : '='} {diff[g].length}
            </strong>
            {changeNames[g]}
          </button>
        ))}
      </div>
      <button
        className="link"
        onClick={() => (p.to === 'own' ? p.go('edit') : p.go('map', { goal: p.to }))}
      >
        {en ? 'Show ' + names[p.to] + ' on the map' : names[p.to] + ' auf der Karte'} <ArrowRight />
      </button>
      {shown.map((g) => (
        <section key={g} className="changes">
          <h2>
            {changeNames[g]} ({diff[g].length})
          </h2>
          {diff[g].map((s) => (
            <button
              aria-pressed={p.target?.id === s.id}
              className="plainRow"
              key={s.id}
              onClick={() => p.locate(p.target?.id === s.id ? null : s)}
            >
              <span>
                {s.name}
                <small>
                  {s.district} · {climate(s)}
                </small>
              </span>
              <LocateFixed />
            </button>
          ))}
        </section>
      ))}
    </>
  )
}
function Example() {
  const p = usePlan(),
    { t, en } = p,
    s = p.model.sites[p.example],
    tap = p.model.water[s.airTap]
  const [air, walk] = [Math.round(s.air), Math.round(p.route.length)]
  return (
    <>
      <Back onClick={() => p.go('map')} />
      <h1 className="smallTitle">{t('Warum 300 Meter?', 'Why 300 metres?')}</h1>
      <p>
        {en ? (
          <>
            A fountain is within 300 metres of{' '}
            {p.model.sites.filter((site) => site.air <= 300).length} play areas in a straight line.
            Follow the paths and only {p.model.sites.filter((site) => !isNew(site.walk)).length} are
            still within 300 metres.
          </>
        ) : (
          <>
            Bei {p.model.sites.filter((site) => site.air <= 300).length} Spielflächen liegt ein
            Brunnen im Umkreis von 300 Metern. Zu Fuß sind es nur bei{' '}
            {p.model.sites.filter((site) => !isNew(site.walk)).length} Spielflächen höchstens 300
            Meter.
          </>
        )}
      </p>
      <label className="exampleSelect">
        {t('Beispiel wählen', 'Choose an example')}
        <select value={p.example} onChange={(e) => p.patch({ example: Number(e.target.value) })}>
          {p.model.examples.map((e) => (
            <option key={e.id} value={e.id}>
              {p.model.sites[e.id].district} · {p.model.sites[e.id].name}
            </option>
          ))}
        </select>
      </label>
      <div className="exampleStats">
        <div>
          <span className="digits">{String(air)}</span>
          {t('m Luftlinie', 'm straight line')}
        </div>
        <div>
          <span className="digits">{String(walk)}</span>
          {t('m Fußweg', 'm walking route')}
        </div>
      </div>
      <div className="step">
        <b>A</b>
        <span>
          {s.name}
          <small>
            {t('Spielfläche ·', 'Play area ·')} {s.district}
          </small>
        </span>
      </div>
      <div className="step">
        <b>B</b>
        <span>
          {tap.name}
          <small>
            {t(
              'Nächster Brunnen nach Luftlinie · Nr.',
              'Nearest fountain in a straight line · No.',
            )}{' '}
            {tap.id}
          </small>
        </span>
      </div>
      <p>
        {en ? (
          <>
            The walk to the same fountain is about {detourMeters(p.route.length, s.air)} metres
            longer than the straight-line distance. The yellow dots mark connections to the walking
            network.
          </>
        ) : (
          <>
            Der Weg zum selben Brunnen ist rund {detourMeters(p.route.length, s.air)} Meter länger
            als die Luftlinie. Die gelben Punkte zeigen den Anschluss ans Wegenetz.
          </>
        )}
      </p>
      <p>
        {s.walkTap !== undefined && s.walkTap !== s.airTap && s.walk !== null && (
          <>
            {en ? (
              <>
                <strong>Another fountain is closer on foot.</strong> The modelled walk to{' '}
                {p.model.water[s.walkTap].name} is {Math.round(s.walk)} m.{' '}
              </>
            ) : (
              <>
                <strong>Zu Fuß ist ein anderer näher.</strong> Bis zum Brunnen{' '}
                {p.model.water[s.walkTap].name} sind es im Modell {Math.round(s.walk)} m.{' '}
              </>
            )}
          </>
        )}
        {en ? (
          'We use 300 metres as a short walk. Missing paths or imprecise entrance locations can make the detour look longer. The route still needs to be checked on site.'
        ) : (
          <>
            300 Meter sind eine Annahme für einen kurzen Fußweg. Fehlende Wege oder ungenaue
            Eingänge können den Umweg vergrößern. Der Weg ist vor Ort noch zu prüfen.
          </>
        )}
      </p>
      <Button className="primary" onClick={() => p.go('compare', { from: 'reach', to: 'balance' })}>
        {t('Zum Vergleich', 'Compare plans')}
        <ArrowRight />
      </Button>
    </>
  )
}
export function Panel() {
  const p = usePlan(),
    { t, en, names, number } = p,
    ref = useRef<HTMLElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = 0
  }, [p.mode, p.scope, p.focus])
  useEffect(() => {
    if (p.mode === 'edit' && p.focus === null && p.own.length === p.k && ref.current)
      ref.current.scrollTop = 0
  }, [p.mode, p.focus, p.own.length])
  return (
    <aside
      id="planung"
      ref={ref}
      tabIndex={-1}
      aria-label={t('Standortplanung', 'Site planning')}
      className={'panel ' + (p.mode === 'map' && p.focus === null ? 'overview' : 'inner')}
    >
      {p.changed && (
        <button className="notice" onClick={() => p.warn(false)}>
          {t(
            'Der Datenstand hat sich geändert oder der Link ist unvollständig. Bitte prüfe die Auswahl.',
            'The data has changed or the link is incomplete. Check your selection.',
          )}{' '}
          <b>{t('Schließen', 'Close')}</b>
        </button>
      )}
      {p.focus !== null ? (
        <Detail key={p.focus} />
      ) : p.mode === 'edit' ? (
        <Edit />
      ) : p.mode === 'compare' ? (
        <Compare />
      ) : p.mode === 'example' ? (
        <Example />
      ) : (
        <Overview />
      )}
      <span role="status" className="sr-only">
        {en ? (
          <>
            {names[p.current]} serves {p.result.total} additional play areas, including{' '}
            {p.result.warm} hot areas, and {number(p.result.people)} more residents.
          </>
        ) : (
          <>
            {names[p.current]} erreicht {p.result.total} zusätzliche Flächen, davon {p.result.warm}{' '}
            warm. {number(p.result.people)} Menschen zusätzlich.
          </>
        )}
      </span>
    </aside>
  )
}
