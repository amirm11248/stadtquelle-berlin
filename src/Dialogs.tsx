import { lazy, Suspense, useState, useRef, useEffect } from 'react'
import { Dialog } from 'radix-ui'
import { ArrowRight, Copy, X, Download, Check, Printer } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { Button } from './components/ui/button'
import { NumberTicker } from './components/ui/number-ticker'
import { fetchJSON, pretty, isNew, local, nearbyGroups } from './model'
import { usePlan } from './state'
const Sensitivity = lazy(() => import('./Sensitivity'))
const englishTitles = {
  help: 'How it works',
  method: 'Data & methods',
  goals: 'Planning goals',
  metrics: 'What changes?',
  share: 'Share plan',
  reset: 'Change district?',
  copy: 'Replace your plan?',
}
const titles = {
  help: 'So geht’s',
  method: 'Daten & Methode',
  goals: 'Planungsziele',
  metrics: 'Was ändert sich?',
  share: 'Plan teilen',
  reset: 'Bezirk wechseln?',
  copy: 'Auswahl ersetzen?',
}
const datasetTitles = [
  'Drinking fountains',
  'Public playgrounds',
  'Pedestrian network',
  'Climate analysis 2022',
  'ALKIS district boundaries',
  'Urban structure 2020',
  'Main road network',
  'Social development monitoring 2025',
]
const datasets = [
  ['Trinkwasserbrunnen', 'trinkwasserbrunnen-wfs-47dba2c3', 'trinkwasserbrunnen'],
  [
    'Öffentliche Spielplätze',
    'grunanlagenbestand-berlin-einschliesslich-der-offentlichen-spielplatze-wfs-737fd0a4',
    'gruenanlagen',
  ],
  ['Fußgängernetz', 'fussgangernetz-wfs-f1995e5e', 'fussgaengernetz'],
  ['Klimaanalyse 2022', 'klimaanalysekarten-2022-umweltatlas-wfs-255aead2', 'ua_klimaanalyse_2022'],
  ['ALKIS Bezirke', 'alkis-berlin-bezirke-wfs-ced31d7d', 'alkis_bezirke'],
  ['Stadtstruktur 2020', 'stadtstruktur-2020-umweltatlas-wfs-cca244ae', 'ua_stadtstruktur_2020'],
  ['Übergeordnetes Straßennetz', 'ubergeordnetes-strassennetz-bestand-wfs-bd47aaa2', 'strnetz'],
  [
    'Monitoring Soziale Stadtentwicklung 2025',
    'monitoring-soziale-stadtentwicklung-mss-2025-wfs-67692212',
    'mss_2025',
  ],
]
function Goals() {
  const { en } = usePlan()
  return (
    <div className="definitions">
      <p>
        {en
          ? 'Equity and Margin retain at least 80% of maximum reach for the same scope and site limit. Equity prioritises areas in low or very low status neighbourhoods (MSS 2025, Dec 2024). Across Berlin, ties favour the three districts with lowest coverage. Status describes neighbourhoods, never individual visitors. Margin maximises new areas within 280 m while existing supply stays at 300 m. Both thresholds are planning choices.'
          : 'Gerechtigkeit und Mit Abstand sichern mindestens 80 % der maximalen Reichweite bei gleicher Anzahl und gleichem Gebiet. Gerechtigkeit priorisiert Flächen in Quartieren mit niedrigem oder sehr niedrigem Status (MSS 2025, Dezember 2024). Berlinweit zählen bei Gleichstand die drei Bezirke mit geringster Abdeckung. Der Status beschreibt Quartiere, keine Personen. Mit Abstand maximiert neue Flächen bis 280 m bei unverändertem Bestand bis 300 m. Beide Schwellen sind Planungsannahmen.'}
      </p>
      <p>
        {en ? (
          <>
            {' '}
            <b>Reach</b> puts the most additional play and exercise areas within walking distance of
            a fountain. Hot areas break a tie.
          </>
        ) : (
          <>
            <b>Reichweite</b> bringt möglichst viele weitere Spiel- und Bewegungsflächen in Gehweite
            eines Brunnens. Bei Gleichstand zählen warme Flächen.
          </>
        )}
      </p>
      <p>
        {en ? (
          <>
            {' '}
            <b>Balance</b> keeps at least 80% of the maximum reach and then serves as many hot areas
            as possible.
          </>
        ) : (
          <>
            <b>Kompromiss</b> sichert mindestens 80 % der maximalen Reichweite. Dann zählen
            möglichst viele warme Flächen.
          </>
        )}
      </p>
      <p>
        {en ? (
          <>
            {' '}
            <b>Heat</b> puts the areas identified as hot by the climate model first. Overall reach
            breaks a tie.
          </>
        ) : (
          <>
            <b>Hitze</b> gibt den Spielflächen Vorrang, auf denen es laut Klimamodell besonders warm
            wird. Bei Gleichstand zählt die Reichweite.
          </>
        )}
      </p>
      <p>
        {en ? (
          <>
            {' '}
            <b>Residents</b> finds sites that would benefit the most people living nearby. The
            number of play areas breaks a tie.
          </>
        ) : (
          <>
            <b>Wohnen</b> sucht Standorte, von denen möglichst viele Menschen in der Nachbarschaft
            profitieren. Bei Gleichstand zählt die Zahl der Spielflächen.
          </>
        )}
      </p>
    </div>
  )
}
function Method() {
  const { t, en } = usePlan()
  return (
    <>
      <p>
        {t(
          'Wo lohnen sich fünf neue Trinkbrunnen? Wir vergleichen mögliche Standorte an Berliner Spiel- und Bewegungsflächen. Die Vorschläge gelten für ein Sommermodell. Vor einem Bau müssten die Bezirke und Wasserbetriebe jeden Ort prüfen.',
          'Where would new drinking fountains help most? We compare sites by Berlin’s play and exercise areas under summer conditions. The districts and Berliner Wasserbetriebe would need to check each site before construction.',
        )}
      </p>
      <p>
        <a href="https://github.com/amirm11248/stadtquelle-berlin">
          {t('Quellcode und Methode auf GitHub', 'Source and methods on GitHub')}
        </a>{' '}
        ·{' '}
        <a href="./stadtquelle-source.zip" download>
          {t('Quellarchiv', 'Source ZIP')}
        </a>
      </p>
      <p>
        <a href="./evidence/desktop-audit.json">
          {t('Prüfprotokoll der 20 Modellwege', 'Audit of 20 model routes')}
        </a>{' '}
        · <a href="./evidence/scenarios.csv.gz">CSV (gzip)</a>
      </p>
      <p>
        {t(
          'Nach dem Entpacken der eingefrorenen Daten im Quellordner',
          'After extracting the frozen inputs into the project',
        )}{' '}
        · <code>python model/replay.py replay .runs/reproduction</code>
      </p>
      <Goals />
      <p>
        {t(
          'PET ist die physiologisch äquivalente Temperatur, ein Modell für Wärmebelastung und keine gemessene Lufttemperatur. 35 °C ist unsere Schwelle. Einschränkungen sind Datenbankeinträge. Der Betrieb ist unbekannt.',
          'Physiological equivalent temperature (PET) models thermal stress. It is distinct from measured air temperature. We chose 35 °C as our threshold. Restrictions are recorded in the source. Current operation is unknown.',
        )}
      </p>
      <p>
        {t(
          'ChatGPT und Codex halfen bei Konzept, Gestaltung, Datenaufbereitung, Code und Tests. Keine KI im laufenden Modell.',
          'ChatGPT and Codex assisted with concept, design, data processing, code and tests. No runtime AI.',
        )}
      </p>
      <p>
        <a href="./evidence/aerial/index.html">
          {t('Luftbilder & Modellwege', 'Aerial route review')}
        </a>{' '}
        · <a href="./evidence/data-quality.json">{t('Datenqualität', 'Data quality')}</a> ·{' '}
        <a href="./evidence/manifest.json">{t('Quelldaten', 'Input manifest')}</a> ·{' '}
        <a href={t('./plaene.html', './plans.html')}>{t('Alle Budgets', 'All budgets')}</a>
      </p>
      <p>
        {t(
          'Die Liste zeigt, wie viel jeder Standort zusätzlich zu den vorherigen bringt. Öffnest du einen Standort, siehst du, was ohne ihn wegfiele. Bei Überschneidungen unterscheiden sich die beiden Zahlen.',
          'The list shows what each site adds to the ones above it. Open a site to see what the plan would lose without it. The two figures can differ where coverage overlaps.',
        )}
      </p>
      <details>
        <summary>
          {t('Von 1.886 Flächen zu 1.648 Standorten', 'From 1,886 play areas to 1,648 sites')}
        </summary>
        <p>
          {t(
            '1.795 Einträge tragen die Widmung „gewidmet“. Bei 147 liegt der Innenpunkt mehr als 50 m vom Modellnetz entfernt. Die übrigen 1.648 Flächen bilden die Nachfrage. Ihr jeweils nächster Punkt auf einem Weg ist zugleich ein möglicher Brunnenstandort. Teilflächen einer Anlage zählen einzeln.',
            'Of the 1,795 officially designated areas, 147 have an interior point more than 50 m from the walking network. The other 1,648 are included. The nearest point on a path is a potential fountain site. Sections of the same facility count separately.',
          )}
        </p>
        <p>
          {t(
            'Von 242 Brunnen fallen acht wegen vermerkter Einschränkungen und 15 wegen der Entfernung zum Netz heraus. Ein Eintrag garantiert keinen aktuellen Betrieb.',
            'Of 242 fountains, eight have recorded restrictions and 15 more are too far from the network. A listing does not guarantee that the fountain is running today.',
          )}
        </p>
        <p>
          {t(
            'Von 209.194 Wegeabschnitten bleiben 208.250 öffentliche, beidseitig begehbare Abschnitte ohne Enddatum. Wir teilen sie an jedem Anschluss. Dijkstra berechnet den kürzesten Weg einschließlich der geraden Zuwege in ETRS89 / UTM 33N. Wir nehmen keine zusätzlichen Verbindungen an Kreuzungen an.',
            'Of 209,194 path segments, we use 208,250 that are public, walkable in both directions and have no end date. We split them at each connection. Dijkstra’s algorithm finds the shortest path including straight connections at the ends, using ETRS89 / UTM 33N. Crossing lines are connected only where the network defines a junction.',
          )}
        </p>
        <p>
          {t(
            'Im Bezirk zählen nur die dortigen Spielflächen und Wohnzellen. Für den Vorschlag gilt der Bezirk der Spielfläche. Der nächste Punkt am Weg kann jenseits der Grenze liegen. Das trifft in Berlin auf vier mögliche Standorte zu. Wege und bestehende Brunnen zählen auch über Bezirksgrenzen hinweg. Jeder Bezirk bekommt ein eigenes Budget. Die Ergebnisse sind deshalb nicht addierbar.',
            'District plans count only local play areas and census cells. A proposed site belongs to the district of its play area. For four sites the nearest path lies across the boundary. Paths and existing fountains in neighbouring districts still count. Each district gets its own budget, so district results cannot be added together.',
          )}
        </p>
      </details>
      <details>
        <summary>{t('Hitze und fehlende Werte', 'Heat and missing data')}</summary>
        <p>
          {t(
            '„Warm“ bedeutet mindestens 35 °C physiologisch äquivalente Temperatur (PET) um 14 Uhr im Klimamodell 2022. Die Schwelle ist eine Projektannahme. PET beschreibt das Wärmeempfinden. Es ist keine gemessene Lufttemperatur.',
            'We classify a play area as hot if the 2022 climate model gives a physiologically equivalent temperature (PET) of at least 35 °C at 2 pm. We chose this threshold for the project. PET describes how hot it feels and can differ from air temperature.',
          )}
        </p>
        <p>
          {t(
            'Für 88 Flächen fehlt ein eindeutiger Wert aus den Grün-, Frei- und Siedlungsflächen. Sie zählen zur Reichweite. Wie warm sie sind, bleibt offen.',
            'The climate layers for green, open and built-up spaces give no unambiguous reading for 88 areas. They still count towards reach. Their heat exposure is unknown.',
          )}
        </p>
      </details>
      <details>
        <summary>{t('Wohnbevölkerung und Unsicherheit', 'Residents and uncertainty')}</summary>
        <p>
          {t(
            'Jede 100-m-Zelle zählt einmal mit allen veröffentlichten Einwohnern, wenn ihr Mittelpunkt erstmals in Reichweite liegt. Die Übersicht rundet größere Wohnzahlen auf Hunderter. Die CSV enthält Rechenwerte. Wie viele Menschen tatsächlich trinken, wissen wir nicht.',
            'When the centre of a 100 m square first comes within reach, we count all its recorded residents once. The overview rounds larger figures to the nearest hundred. The CSV gives unrounded model values. Actual fountain use is unknown.',
          )}
        </p>
        <p>
          {en ? (
            <>
              {' '}
              The census of 15 May 2022 counts 3,595,261 residents in 40,662 cells centred in
              Berlin. The{' '}
              <a
                href="https://www.statistik-berlin-brandenburg.de/news/2024/zensus-melderegister/"
                target="_blank"
                rel="noreferrer"
              >
                official total
              </a>{' '}
              is 2,745 higher. Boundary cells, privacy protections and differences in who is counted
              may all contribute. Their exact effects are unknown.
            </>
          ) : (
            <>
              Der Zensus vom 15.05.2022 weist in 40.662 Zellen mit Mittelpunkt in Berlin 3.595.261
              Menschen aus. Die{' '}
              <a
                href="https://www.statistik-berlin-brandenburg.de/news/2024/zensus-melderegister/"
                target="_blank"
                rel="noreferrer"
              >
                amtliche Summe
              </a>{' '}
              liegt um 2.745 höher. Grenzzellen, Geheimhaltung und die abweichende Grundgesamtheit
              können dazu beitragen. Der genaue Anteil bleibt offen.
            </>
          )}
        </p>
        <p>
          {t(
            '91,49 % der veröffentlichten Bevölkerung liegen höchstens 50 m vom Wegenetz entfernt. Je nach Bezirk sind es 84,65 bis 95,91 %. Das kann eng bebaute Wohnlagen bevorzugen. Alle Vorschläge nutzen dieselben 1.648 möglichen Punkte an Spielflächen.',
            'For 91.49% of the recorded population, the cell centre is within 50 m of the walking network. Districts range from 84.65% to 95.91%. This can favour densely built neighbourhoods. All plans use the same 1,648 potential sites next to play areas.',
          )}
        </p>
      </details>
      <details>
        <summary>{t('Auswahl und Gegenprobe', 'How we select and check sites')}</summary>
        <p>
          {t(
            'Python, Shapely und NetworkX bilden das Netz. SciPy mit HiGHS wählt Standorte per ganzzahliger Optimierung. Jedes erreichte Ziel wird vor dem nächsten festgeschrieben. Für Reichweite, Hitze und Kompromiss entscheidet danach die Summe der PET-Anteile über 35 °C. Bei fünf Brunnen sind alle Plätze fest belegt. Sonst zählen bei Gleichstand weniger Punkte, zuletzt die kleinere ID-Summe. Mehrere gleich gute Lösungen sind möglich.',
            'Python, Shapely and NetworkX build the network. SciPy and HiGHS select sites using integer optimisation. Each result is fixed before the next goal is optimised. Reach, Heat and Balance then favour a higher sum of PET degrees above 35 °C. Five means exactly five. Otherwise ties favour fewer sites, then a smaller ID sum. Several plans can be equally good.',
          )}
        </p>
        <p>
          {t(
            'In Berlin erreichen die fünf einzeln besten Punkte zusammen nur 12 neue Flächen. Zieht man nach jeder Wahl bereits erreichte Orte ab, sind es 26. Das entspricht dem Maximum. 1.000 Zufallsauswahlen ergeben im Median 7.',
            'Berlin’s five strongest individual sites serve only 12 new play areas together. Accounting for overlap after each choice brings that to 26, the maximum. The median for 1,000 random plans is seven.',
          )}
        </p>
        <p>
          {en ? (
            <>
              {' '}
              A separate calculation from the source data confirms the play area and population
              figures for 260 original radius results and all 390 selectable plans. The source
              download includes the check in <code>model/audit.py</code>.
            </>
          ) : (
            <>
              Eine zweite Berechnung aus den Quelldaten bestätigt die Flächen- und Wohnzahlen für
              260 ursprüngliche Radiusläufe und alle 390 wählbaren Pläne. Das Prüfskript liegt im
              Quellcode unter <code>model/audit.py</code>.
            </>
          )}
        </p>
        <p>
          {t(
            'Der tatsächliche Eingang, Sperren, Wasserleitungen und Entwässerung erfordern eine Ortsprüfung. Weder Barrierefreiheit noch Baubarkeit sind bestätigt.',
            'Entrances, closures, pipes and drainage need to be checked on site. Step-free access and construction feasibility remain unverified.',
          )}
        </p>
      </details>
      <details>
        <summary>{t('KI-Einsatz und Datenlücken', 'AI use and data gaps')}</summary>
        <p>
          {t(
            'ChatGPT und OpenAI Codex halfen bei Konzept, Recherche, Datenaufbereitung, Modellierung, Programmierung, Gestaltung, Text und Tests. Die Zahlen werden mit den veröffentlichten Skripten aus den Quelldaten berechnet.',
            'ChatGPT and OpenAI Codex assisted with the concept, research, data preparation, modelling, coding, design, writing and tests. The published scripts calculate the results from the source data.',
          )}
        </p>
        <p>
          {t(
            'Für genauere Wege bräuchten wir die Eingänge der Spielplätze und aktuelle Wegsperrungen. Gemeinsame Kennungen für Teilflächen würden zeigen, wie viele eigenständige Anlagen profitieren. Bei Brunnen wären datierte Angaben zu Betrieb, Reparaturen und Winterpausen hilfreich.',
            'Mapped playground entrances and current path closures would improve route estimates. Shared IDs for sections of a playground would help count distinct facilities. Dated operating status, repairs and winter closures would help distinguish available fountains.',
          )}
        </p>
      </details>
      <details>
        <summary>{t('Quellen, Lizenzen und Quellcode', 'Sources, licences and code')}</summary>
        <p>
          {t(
            'Grunddaten vom 18.12.2026, MSS und weitere Luftbilder vom 27.12.2026. Die Portaleinträge zum Fußgängernetz und zu den Brunnen nennen als letzte Aktualisierung den 14. Mai 2019 und den 15. Juni 2025. Neuere Wege oder Sperren können fehlen.',
            'Base data retrieved on 18 Dec 2026, MSS and additional aerial views on 27 Dec 2026. The portal lists 14 May 2019 as the last update for the pedestrian network and 15 June 2025 for drinking fountains. Recent paths or closures may be missing.',
          )}
        </p>
        <p>
          Geoportal Berlin · <a href="https://www.govdata.de/dl-de/zero-2-0">DL-DE-Zero 2.0</a>.{' '}
          {t(
            'Für StadtQuelle gefiltert, verknüpft und kartiert. WFS öffnet die technische Beschreibung des jeweiligen Geodienstes.',
            'Filtered, linked and mapped for StadtQuelle. Each WFS link opens the technical description of the geodata service.',
          )}
        </p>
        <ul>
          <li>
            <a href="https://daten.berlin.de/datensaetze/digitale-farbige-orthophotos-2025-dop20rgbi-wms-6529de5a">
              {t(
                'Luftbild 2025 · Sichtprüfung am 26.12.2026',
                '2025 aerial imagery · visual checks on 26 Dec 2026',
              )}
            </a>
          </li>
          {datasets.map(([name, path, service], i) => (
            <li key={path}>
              <a
                href={'https://daten.berlin.de/datensaetze/' + path}
                target="_blank"
                rel="noreferrer"
              >
                {en ? datasetTitles[i] : name}
              </a>{' '}
              ·{' '}
              <a
                href={`https://gdi.berlin.de/services/wfs/${service}?service=WFS&request=GetCapabilities`}
                target="_blank"
                rel="noreferrer"
                aria-label={`WFS · ${en ? datasetTitles[i] : name}`}
              >
                WFS
              </a>
            </li>
          ))}
        </ul>
        <p>
          <a
            href="https://www.destatis.de/DE/Themen/Gesellschaft-Umwelt/Bevoelkerung/Zensus2022/_publikationen.html"
            target="_blank"
            rel="noreferrer"
          >
            {t(
              'Zensus 2022 · Bevölkerungszahlen in Gitterzellen',
              '2022 Census · Population by grid cell',
            )}
          </a>{' '}
          © Statistische Ämter des Bundes und der Länder, 2024.{' '}
          <a href="https://www.govdata.de/dl-de/by-2-0">DL-DE/BY-2.0</a>.{' '}
          {t(
            'Berliner Ausschnitt und eigene Berechnung.',
            'Berlin subset with our own calculations.',
          )}
        </p>
        <p>
          {t(
            'Die Punktmatrix zeigt die Landnutzung. Die blauen Punkte stehen für Brunnen. Manche Nummern stehen neben dem Standort, damit du auch nahe Punkte und Wohnzellen siehst. Eine Linie zeigt dann zum Standort. Die Grundkarte liegt auf dem gleichen Server wie die Anwendung. Dein Standort wird nicht abgefragt. Wenn du Sprache oder Darstellung selbst wählst, merkt sich dein Browser die Einstellungen.',
            'The dot pattern shows land use. Blue dots mark fountains. Some numbers are offset to keep nearby sites and census cells visible. A line connects each displaced number to its site. The map is hosted with the application. We never request your location. Your browser saves any language or appearance settings you choose.',
          )}
        </p>
        <p>
          {t('Eigene Texte und Grafiken', 'Original text and graphics')} © StadtQuelle Berlin ·{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.{' '}
          {t('Eigener Code unter MIT-Lizenz.', 'Our code is MIT licensed.')}
        </p>
        <p>
          <a href={t('./ergebnisse.html', './results.html')}>
            {t('Alle Ergebnisse als Tabelle', 'All results as a table')}
          </a>{' '}
          ·{' '}
          <a href="./stadtquelle-source.zip" download>
            {t('Quellcode mit Rechenweg', 'Source code and calculations')}
          </a>{' '}
          · <a href="./hinweise.txt">{t('Lizenzhinweise', 'Licence details')}</a>
        </p>
      </details>
    </>
  )
}
function Variants() {
  const p = usePlan()
  const { t, en, number } = p
  const [choices, load] = useState<{ ids: number[]; residents: number }[] | null>()
  useEffect(() => {
    fetchJSON<NonNullable<typeof choices>>('variants.json')
      .then(load)
      .catch(() => load(null))
  }, [])
  if (choices === undefined) return <p>{t('Varianten werden geladen …', 'Loading options …')}</p>
  if (!choices?.length)
    return (
      <p>{t('Die Varianten konnten nicht geladen werden.', 'The options could not be loaded.')}</p>
    )
  return (
    <details>
      <summary>
        {choices.length}{' '}
        {t(
          'Lösungen mit derselben Reichweite und Wärmebilanz',
          'plans tied on reach and heat exposure',
        )}
      </summary>
      <p>
        {en ? (
          <>
            {' '}
            All serve {p.result.total} additional play areas, including {p.result.warm} hot ones.
            The sum of PET degrees above 35 °C is also the same. Depending on the sites, the newly
            served cells contain between {number(choices.at(-1)!.residents)} and{' '}
            {number(choices[0].residents)} residents. These are estimates.
          </>
        ) : (
          <>
            Alle erreichen {p.result.total} zusätzliche Flächen, davon {p.result.warm} warme. Auch
            die Summe der Temperaturanteile über 35 °C PET ist gleich. Je nach Standort wohnen in
            den erreichten Zellen zwischen {number(choices.at(-1)!.residents)} und{' '}
            {number(choices[0].residents)} Menschen. Die Modellzahlen sind Näherungen.
          </>
        )}
      </p>
      <p>
        {t(
          'Hier siehst du nur die Orte, die sich zwischen den Lösungen unterscheiden. Wähle eine Variante für deine eigene Karte.',
          'Only sites that differ between plans are listed here. Choose an option to try it on your own map.',
        )}
      </p>
      {choices.map(({ ids, residents }) => {
        const current = ids.every((i) => p.ids.includes(i))
        const changed = ids.filter((i) => choices.some((c) => !c.ids.includes(i)))
        return (
          <button
            key={ids.join('-')}
            className="plainRow variant"
            disabled={current}
            onClick={() => {
              p.open(null)
              p.copySelection(ids, [
                'Variante übernommen. Vergleiche sie mit dem Vorschlag.',
                'Variant selected. Compare it with the original plan.',
              ])
            }}
          >
            <span>
              {changed
                .map((i) => pretty(p.model.sites[i]) + t(' (Nr. ', ' (No. ') + i + ')')
                .join(' · ')}
              <small>
                {current
                  ? t('Aktueller Vorschlag', 'Current proposal')
                  : t('Als eigene Auswahl übernehmen', 'Use this plan')}
              </small>
            </span>
            <strong>{number(residents)}</strong>
          </button>
        )
      })}
    </details>
  )
}
function MetricsDetail() {
  const p = usePlan(),
    { t, en, number, approx, areaName, names } = p,
    reduced = useReducedMotion(),
    r = p.result
  const series =
    p.scope === 'Berlin'
      ? p.model.curve!.map((n, i) => [i + 1, n])
      : Object.entries(p.model.catalogue!.plans).map(([k, a]) => [
          Number(k),
          a[p.scope].reach.total,
        ])
  const base = p.localSites.filter((s) => !isNew(s.walk)).length
  const sum = (values: Record<string, number>) =>
    Object.entries(values).reduce((a, [d, n]) => a + (local(d, p.scope) ? n : 0), 0)
  return (
    <>
      <p>
        {areaName(p.scope)} · {names[p.current]} · {t('300 m Fußweg', '300 m walk')}
      </p>
      <h3>
        {base} + {r.total} ={' '}
        {reduced ? (
          base + r.total
        ) : (
          <NumberTicker locale={p.locale} startValue={base} value={base + r.total} />
        )}{' '}
        {t('von', 'of')} {number(p.localSites.length)} {t('Flächen', 'play areas')}
      </h3>
      <p>
        {en ? (
          <>
            {' '}
            There are already {base} play and exercise areas within reach of a fountain. Each
            additional area counts once, even if several fountains are close enough.
          </>
        ) : (
          <>
            Bisher haben {base} Spiel- und Bewegungsflächen einen Brunnen in Reichweite. Jede neu
            erreichte Fläche zählt einmal, auch wenn mehrere Brunnen nah genug liegen.
          </>
        )}
      </p>
      <p>
        {en ? (
          <>
            {' '}
            {r.warm} new {r.warm === 1 ? 'area is' : 'areas are'} classified as hot (PET of 35 °C or
            more at 2 pm).{' '}
            {r.missing > 0 && (
              <>
                Climate data is inconclusive for {r.missing} {r.missing === 1 ? 'area' : 'areas'}.
              </>
            )}
          </>
        ) : (
          <>
            {r.warm === 1 ? 'Eine neue Fläche gilt' : r.warm + ' neue Flächen gelten'} als warm (PET
            ab 35 °C um 14 Uhr).{' '}
            {r.missing > 0 && (
              <>
                Für {r.missing === 1 ? 'eine Fläche' : r.missing + ' Flächen'} fehlt ein eindeutiger
                Klimawert.
              </>
            )}
          </>
        )}
      </p>
      <details>
        <summary>
          {t('Wie viele getrennte Orte sind das?', 'How many distinct places is that?')}
        </summary>
        <p>
          {t(
            'Eine Anlage kann mehrere Spielflächen enthalten. Wir fassen testweise die neu erreichten Flächen zusammen, deren Innenpunkte nah beieinander liegen. Auch Ketten zählen als eine Gruppe.',
            'One facility may have several play areas. To see the effect, we group newly served areas whose interior points are close together. A chain of neighbouring areas counts as one group.',
          )}
        </p>
        <table>
          <thead>
            <tr>
              <th>{t('Einzeln', 'Individual')}</th>
              <th>{t('Bis 50 m', 'Up to 50 m')}</th>
              <th>{t('Bis 100 m', 'Up to 100 m')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="text-left">
                {r.total} {t('Flächen', 'areas')}
              </td>
              {[50, 100].map((d) => (
                <td key={d}>
                  {nearbyGroups(r.places, d).length} {t('Gruppen', 'groups')}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
        <p className="mt-3">
          {en ? (
            <>
              {' '}
              The sites stay the same. Straight-line distance alone cannot tell us whether two areas
              belong to the same facility.
            </>
          ) : (
            <>
              Die Standorte bleiben gleich. Die Luftlinie allein sagt nicht, ob die Flächen zu
              derselben Anlage gehören.
            </>
          )}
        </p>
      </details>
      <h3>
        {r.people >= 100 ? t('Rund ', 'About ') : ''}
        {approx(r.people)} {t('Menschen zusätzlich', 'additional residents')}
      </h3>
      <p>
        {en ? (
          <>
            {' '}
            The census cells included in the model contain {number(sum(p.model.population))}{' '}
            residents. Of these, {number(sum(p.model.existing))} already live in cells within reach
            of a fountain. We count everyone in a cell if its centre is within reach. Actual use is
            unknown.
          </>
        ) : (
          <>
            Die auswertbaren Zensuszellen umfassen {number(sum(p.model.population))} Menschen. Davon
            wohnen {number(sum(p.model.existing))} bereits in Zellen mit einem Brunnen in
            Reichweite. Wir zählen alle Bewohner einer Zelle, sobald ihr Mittelpunkt in Reichweite
            liegt. Die tatsächliche Nutzung ist unbekannt.
          </>
        )}
      </p>
      {p.activeK === 5 && p.scope === 'Berlin' && p.current === 'reach' && <Variants />}
      <p>
        {t('Bei festem Bestand bis 300 m', 'At fixed 300 m stock coverage')} ·{' '}
        {
          new Set(
            p.ids.flatMap((i) =>
              p.model.sites[i].reach
                .filter(
                  ([j, d]) =>
                    d > 300 &&
                    d <= 320 &&
                    isNew(p.model.sites[j].walk) &&
                    local(p.model.sites[j].district, p.scope) &&
                    !r.areas.has(j),
                )
                .map(([j]) => j),
            ),
          ).size
        }{' '}
        {t('weitere Flächen über 300 bis 320 m', 'additional areas above 300 through 320 m')}.{' '}
        {r.places.filter((s) => s.walk === null).length} / {r.total}{' '}
        {t(
          'ohne erfassten Bestandsweg im Suchfenster',
          'without a recorded baseline route in the search window',
        )}
        .
      </p>
      <p>
        {number(r.people)}{' '}
        {t('Menschen in neu erreichten Zensuszellen', 'residents in newly reached census cells')} ·{' '}
        {r.E}/{r.total} MSS 3–4 ({r.unknown} ?) · {r.Q} ≤ 280 m · {r.total - r.Q} &gt; 280–300 m.
      </p>
      <details>
        <summary>{t('Maximale Reichweite nach Anzahl', 'Maximum reach by site limit')}</summary>
        <p>
          {t(
            'Klammern zeigen den Zuwachs zur vorigen Zeile. Orte können wechseln.',
            'Parentheses show gains over the previous row. Sites can change.',
          )}
        </p>
        <table>
          <thead>
            <tr>
              <th>{t('Brunnen', 'Sites')}</th>
              <th>+ {t('Flächen', 'Areas')}</th>
              <th>{t('Gesamt', 'Total')}</th>
            </tr>
          </thead>
          <tbody>
            {series.map(([k, n], index) => (
              <tr key={k}>
                <th scope="row">{k}</th>
                <td>
                  {n} (+{n - (series[index - 1]?.[1] ?? 0)})
                </td>
                <td>
                  {n + base}/{p.localSites.length}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      {p.scope === 'Berlin' && (
        <details>
          <summary>{t('Ein Berlin-Plan nach Bezirk', 'One Berlin plan by district')}</summary>
          <p>
            {t('Drei niedrigste Ausgangsanteile', 'Three lowest baseline shares')} ·{' '}
            {p.model.catalogue!.low.join(', ')}. +{r.U}
          </p>
          <table>
            <thead>
              <tr>
                <th>{t('Bezirk', 'District')}</th>
                <th>{t('Vorher', 'Before')}</th>
                <th>{t('Nachher', 'After')}</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(p.model.catalogue!.bases)
                .slice(1)
                .map(([d, [n, total]]) => (
                  <tr key={d}>
                    <th scope="row">{d}</th>
                    <td>
                      {n}/{total}
                    </td>
                    <td>
                      {n + r.places.filter((s) => s.district === d).length}/{total}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </details>
      )}
      <Suspense fallback={<p>{t('Vergleich wird geladen …', 'Loading comparison …')}</p>}>
        <Sensitivity />
      </Suspense>
      <button className="link" onClick={() => p.open('method')}>
        {t('Daten & Methode', 'Data & methods')} <ArrowRight />
      </button>
    </>
  )
}
function Share() {
  const p = usePlan()
  const { t, names } = p
  const ref = useRef<HTMLInputElement>(null)
  const [url] = useState(p.sharedUrl)
  const [status, set] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      set('copied')
    } catch {
      ref.current?.select()
      set('manual')
    }
  }
  return (
    <>
      <p>
        {p.home
          ? t('Dieser Link öffnet die Übersicht.', 'This link opens the overview.')
          : t(
              'Dieser Link öffnet die aktuelle Ansicht mit deiner Standortwahl.',
              'This link opens the current map view with your selection.',
            )}
      </p>
      {['127.0.0.1', 'localhost'].includes(location.hostname) && (
        <p>
          {t(
            'Lokale Vorschau. Der Link funktioniert nur auf diesem Gerät.',
            'Local preview. This link only works on this device.',
          )}
        </p>
      )}
      <input
        ref={ref}
        aria-label={
          p.home
            ? t('Link zur Übersicht', 'Overview link')
            : t('Link zur Auswahl', 'Link to this plan')
        }
        className="url"
        readOnly
        value={url}
        onFocus={(e) => e.target.select()}
      />
      <Button className="primary" onClick={copy}>
        {status === 'copied' ? <Check /> : <Copy />}
        {t('Link kopieren', 'Copy link')}
      </Button>
      <div role="status">
        {status === 'copied'
          ? t('Link kopiert', 'Link copied')
          : status === 'manual'
            ? t(
                'Der Link ist markiert. Kopiere ihn mit der Tastatur.',
                'Link selected. Copy it using your keyboard.',
              )
            : ''}
      </div>
      {!p.home && !!p.ids.length && p.mode !== 'example' && (
        <div className="shareExports">
          <button className="link" onClick={() => window.print()}>
            <Printer />
            {t('Plan drucken oder als PDF sichern', 'Print plan or save as PDF')} ·{' '}
            {names[p.current]}
          </button>
          <button className="link" onClick={p.save}>
            <Download />
            {t('Prüfliste als CSV', 'CSV checklist')} · {names[p.current]}
          </button>
        </div>
      )}
    </>
  )
}
export function Dialogs() {
  const p = usePlan(),
    { t, en, areaName } = p,
    k = p.popup
  const last = useRef<HTMLElement | null>(null)
  return (
    <Dialog.Root
      open={!!k}
      onOpenChange={(v) => {
        if (!v) p.open(null)
      }}
    >
      {k && (
        <Dialog.Portal>
          <Dialog.Overlay className="veil" />
          <Dialog.Content
            className="modal"
            aria-describedby={undefined}
            onOpenAutoFocus={() => {
              last.current = document.activeElement as HTMLElement
            }}
            onCloseAutoFocus={(e) => {
              e.preventDefault()
              last.current?.focus()
            }}
          >
            <div className="row">
              <Dialog.Title>
                {p.home && k === 'share'
                  ? t('Übersicht teilen', 'Share overview')
                  : en
                    ? englishTitles[k]
                    : titles[k]}
              </Dialog.Title>
              <Dialog.Close className="icon" aria-label={t('Schließen', 'Close')}>
                <X />
              </Dialog.Close>
            </div>
            {k === 'method' ? (
              <Method />
            ) : k === 'share' ? (
              <Share />
            ) : k === 'metrics' ? (
              <MetricsDetail />
            ) : k === 'goals' ? (
              <Goals />
            ) : k === 'help' ? (
              <>
                <p>
                  {t(
                    'Wo helfen neue Trinkbrunnen am meisten? Die nummerierten Tropfen zeigen mögliche Standorte. Öffne einen Ort, um seine Fußwege zu sehen.',
                    'Where would five new fountains help most? Numbered drops mark proposed sites. Open one to see the walking routes.',
                  )}
                </p>
                <Goals />
                <p>
                  {t(
                    'Wähle eigene Orte auf der Karte oder in der Liste. Im Vergleich siehst du, welche Spielflächen bei einem Wechsel profitieren.',
                    'Pick your own sites on the map or in the list. Compare plans to see which play areas would gain or lose access.',
                  )}
                </p>
                <Button
                  className="primary"
                  onClick={() => {
                    p.open(null)
                    p.go('example')
                  }}
                >
                  {t('Warum 300 m?', 'Why 300 m?')} <ArrowRight />
                </Button>
                <button
                  className="link"
                  onClick={() => {
                    p.open(null)
                    p.go('edit')
                  }}
                >
                  {t('Eigene Standorte wählen', 'Choose your own sites')} <ArrowRight />
                </button>
              </>
            ) : (
              <>
                <p>
                  {k === 'reset'
                    ? en
                      ? 'Switching to ' +
                        areaName(p.pendingScope) +
                        ' will clear your current selection.'
                      : 'Beim Wechsel zu „' +
                        areaName(p.pendingScope) +
                        '“ wird deine bisherige Auswahl geleert.'
                    : t(
                        'Der Vorschlag ersetzt deine eigene Auswahl.',
                        'This proposal will replace your current selection.',
                      )}
                </p>
                <div className="flex items-center gap-5">
                  <button className="link" onClick={() => p.open(null)}>
                    {t('Abbrechen', 'Cancel')}
                  </button>
                  <Button
                    className="primary grow"
                    onClick={() => {
                      if (k === 'reset') p.switchScope(p.pendingScope)
                      else
                        p.update(p.copyIds, ['Vorschlag übernommen.', 'Plan copied.'], p.objective)
                      p.open(null)
                    }}
                  >
                    {k === 'reset' ? t('Wechseln', 'Change district') : t('Übernehmen', 'Replace')}
                  </Button>
                </div>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      )}
    </Dialog.Root>
  )
}
