import { usePreferences } from './locale'
import { Preferences } from './Preferences'
import { MobileSplit } from './MobileSplit'
import { useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import { House, Map as MapIcon, ArrowLeftRight, Database, Share2, CircleHelp } from 'lucide-react'
import '@astryxdesign/core/reset.css'
import '@astryxdesign/core/astryx.css'
import { Theme } from '@astryxdesign/core/theme'
import { Button } from '@astryxdesign/core/Button'
import { themes, defaultThemeSlug } from './astryx-themes'
import { fetchJSON, type Model, type Catalogue, budgets, goals } from './model'
import { Context, usePlanner } from './state'
import { MapView } from './Map'
import { Panel } from './Panels'
import { Dialogs } from './Dialogs'
import './shadcn.css'
import './style.css'
import './atlas.css'
import { PrintPlan } from './PrintPlan'
import { Introduction } from './Introduction'
import './introduction.css'

const compact = window.matchMedia('(max-width: 950px)')
function watchWidth(notify: () => void) {
  compact.addEventListener('change', notify)
  return () => compact.removeEventListener('change', notify)
}

function App({ model }: { model: Model }) {
  const iconOnly = useSyncExternalStore(watchWidth, () => compact.matches)
  const p = usePlanner(model)
  const { t } = p
  return (
    <MotionConfig reducedMotion="user">
      <Theme theme={themes[defaultThemeSlug]} mode={p.dark ? 'dark' : 'light'}>
        <Context value={p}>
          <a
            className="skip"
            href="#planung"
            onClick={(e) => {
              e.preventDefault()
              if (p.sheet === 'map') p.setSheet('split')
              requestAnimationFrame(() => document.getElementById('planung')?.focus())
            }}
          >
            {t('Zum Inhalt', 'Skip to content')}
          </a>
          <header>
            <button
              className="brand"
              onClick={() => p.setHome(true)}
              aria-label={t('StadtQuelle Berlin · Übersicht', 'StadtQuelle Berlin · Overview')}
            >
              <img src={import.meta.env.BASE_URL + 'drop.svg'} alt="" width="34" height="40" />
              StadtQuelle <span>Berlin</span>
            </button>
            <nav aria-label={t('Hauptmenü', 'Main navigation')}>
              <button aria-pressed={p.home} onClick={() => p.setHome(true)}>
                <House />
                {t('Übersicht', 'Overview')}
              </button>
              <button
                aria-pressed={!p.home && p.mode !== 'compare'}
                onClick={() => {
                  p.go('map')
                  p.overview()
                }}
              >
                <MapIcon />
                {t('Karte', 'Map')}
              </button>
              <button
                aria-pressed={!p.home && p.mode === 'compare'}
                onClick={() => {
                  if (p.mode !== 'compare') p.compare()
                  else p.setHome(false)
                }}
              >
                <ArrowLeftRight />
                {t('Vergleich', 'Compare')}
              </button>
              <button onClick={() => p.open('method')}>
                <Database />
                {t('Daten', 'Data')}
              </button>
            </nav>
            <div className="actions">
              <Preferences />
              <button
                className="helpButton"
                aria-label={t('So geht’s', 'Help')}
                onClick={() => p.open('help')}
              >
                <CircleHelp />
                <span>{t('So geht’s', 'Help')}</span>
              </button>
              <div className="shareAction">
                <Button
                  aria-label={t('Teilen', 'Share')}
                  isIconOnly={iconOnly}
                  label={t('Teilen', 'Share')}
                  variant="secondary"
                  icon={<Share2 size={16} />}
                  onClick={() => p.open('share')}
                />
              </div>
            </div>
          </header>
          {p.home ? (
            <Introduction />
          ) : (
            <main data-sheet={p.sheet}>
              <MobileSplit />
              <Panel />
              <MapView />
            </main>
          )}
          <Dialogs />
          <PrintPlan />
        </Context>
      </Theme>
    </MotionConfig>
  )
}
function LoadError() {
  const { t } = usePreferences()
  return (
    <div className="error">
      <Preferences />
      <h1>{t('Die Daten konnten nicht geladen werden.', 'The data could not be loaded.')}</h1>
      <a href={t('./ergebnisse.html', './results.html')}>
        {t('Ergebnistabelle anzeigen', 'View the results table')}
      </a>
      <button onClick={() => location.reload()}>{t('Erneut versuchen', 'Try again')}</button>
    </div>
  )
}
const root = createRoot(document.getElementById('root')!)
Promise.all([
  fetchJSON<Omit<Model, 'plans'>>('places.json'),
  fetchJSON<number[]>('curve.json'),
  fetchJSON<Catalogue>('budgets.json'),
  fetchJSON<NonNullable<Model['context']>>('context.json'),
])
  .then(([data, curve, catalogue, context]) => {
    if (
      catalogue.schema !== 2 ||
      catalogue.version !== data.version ||
      context.length !== data.sites.length
    )
      throw Error('version')
    for (const k of budgets)
      for (const d of Object.keys(catalogue.bases))
        for (const g of [...goals, 'equity', 'robust'] as const) {
          const ids = catalogue.plans[k][d][g].ids
          if (
            !ids.length ||
            ids.length > k ||
            new Set(ids).size !== ids.length ||
            ids.some(
              (i) =>
                !Number.isInteger(i) ||
                !data.sites[i] ||
                (d !== 'Berlin' && data.sites[i].district !== d),
            )
          )
            throw Error('sites')
        }
    root.render(
      <App
        model={{
          ...data,
          windows: [
            ...new Set(
              ['reach', 'equity', 'robust'].flatMap(
                (g) =>
                  catalogue.plans[5].Berlin[g as keyof (typeof catalogue.plans)[5]['Berlin']].ids,
              ),
            ),
          ],
          catalogue,
          curve,
          context,
          plans: catalogue.plans[5],
        }}
      />,
    )
  })
  .catch(() => root.render(<LoadError />))
