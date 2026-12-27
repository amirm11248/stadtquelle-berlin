import { ArrowRight, Map, Footprints, ArrowLeftRight } from 'lucide-react'
import { useState } from 'react'
import { pixels } from './routePixels'
import { changes, evaluate, isNew, local } from './model'
import { usePlan } from './state'

export function Introduction() {
  const p = usePlan()
  const { t, model, names, number } = p
  const { reach } = model.plans.Berlin
  const airCount = model.sites.filter((s) => s.air <= 300).length
  const covered = model.sites.filter((site) => !isNew(site.walk)).length
  const route =
    model.examples.find((e) => model.sites[e.id].name.includes('Hagenower Ring 54')) ??
    model.examples[0]
  const site = model.sites[route.id]
  const air = Math.round(site.air)
  const walk = Math.round(route.length)
  const berlin = p.scope === 'Berlin'
  const shift = changes(
    evaluate(model, model.catalogue!.plans[p.k][p.scope].reach.ids, p.scope),
    evaluate(model, model.catalogue!.plans[p.k][p.scope].balance.ids, p.scope),
  )
  const switched = shift.lost.length + shift.added.length
  return (
    <main className="welcome" id="planung" tabIndex={-1}>
      <div className="cover">
        <div className="welcomeWidth">
          <div className="routeLead">
            <div className="routePlace">Hagenower Ring · Berlin-Lichtenberg</div>
            <h1>
              {air} m {t('Luftlinie.', 'direct.')}
              <br />
              {walk} m {t('zu Fuß.', 'on foot.')}
            </h1>
            <p>
              {t(
                'Der Brunnen wirkt vom Spielplatz aus nah. Doch zwischen beiden stehen Wohnhäuser. Im Berliner Fußgängernetz ist der Weg mehr als doppelt so lang wie die Luftlinie.',
                'The drinking fountain looks close to the playground. On Berlin’s pedestrian network, the route is more than twice as long as the straight line.',
              )}
            </p>
            <strong>
              {t(
                'Wo helfen fünf neue Brunnen in Berlin am meisten?',
                'Where would five new fountains help Berlin most?',
              )}
            </strong>
            <button onClick={() => p.go('map')}>
              <Map />
              {t('Karte öffnen', 'Open map')}
            </button>
            <a
              className="districtJump"
              href="#studyTitle"
              onClick={(e) => {
                e.preventDefault()
                const study = document.getElementById('studyTitle')
                study?.focus({ preventScroll: true })
                study?.scrollIntoView({ block: 'start' })
              }}
            >
              {t('Bezirke vergleichen', 'Compare districts')}
            </a>
          </div>
          <RoutePhoto air={air} walk={walk} />
        </div>
      </div>
      <div className="welcomeWidth">
        <div className="stories">
          <section>
            <h2>
              <Footprints />
              {t('Warum zählt der Fußweg?', 'Why measure the walk?')}
            </h2>
            <p>
              {t(
                `Von ${number(model.sites.length)} Spielflächen liegen ${airCount} im 300-Meter-Radius eines Brunnens. Misst man den Fußweg, bleiben ${covered}. Fünf neue Brunnen könnten im Sommermodell bis zu ${reach.total} weitere Flächen erreichen.`,
                `Of ${number(model.sites.length)} play areas, ${airCount} lie within a 300-metre radius of a fountain. Only ${covered} qualify on foot. Five new fountains could serve up to ${reach.total} more in the summer model.`,
              )}
            </p>
            <p>
              {airCount - covered} {t('Fälle Unterschied', 'cases differ')} · {model.water.length}{' '}
              {t('Brunnen im Sommermodell', 'summer-model fountains')} · 18.12.2026 · +
              {p.number(Math.round((reach.total / model.sites.length) * 1000) / 10)}{' '}
              {t('Prozentpunkte', 'percentage points')}
            </p>
            <div className="distances">
              {[
                [t('Luftlinie', 'Straight line'), airCount],
                [t('Fußweg', 'Walking route'), covered],
              ].map(([label, n]) => (
                <div key={label}>
                  {label}
                  <span>
                    <i style={{ width: (100 * Number(n)) / airCount + '%' }} />
                  </span>
                  <b>{n}</b>
                </div>
              ))}
            </div>
            <button onClick={() => p.go('example', { example: route.id })}>
              {t('Weg auf der Karte zeigen', 'Show the walking route')}
              <ArrowRight />
            </button>
          </section>
          <section>
            <h2>
              <ArrowLeftRight />
              {t('Was ist wichtiger?', 'Which goal matters more?')}
            </h2>
            <p>
              {t(
                '„Reichweite“ erreicht möglichst viele Spielflächen. „Kompromiss“ bevorzugt stärker hitzebelastete Flächen.',
                'Reach brings water close to as many play areas as possible. Balance gives more weight to places that get especially hot in summer.',
              )}
            </p>
            <p className="shiftNote">
              {switched
                ? t(
                    `Beim Wechsel ändert sich für ${switched} ${switched === 1 ? 'Fläche' : 'Flächen'} der Zugang. ${shift.lost.length} ${shift.lost.length === 1 ? 'fällt' : 'fallen'} weg, ${shift.added.length} ${shift.added.length === 1 ? 'kommt' : 'kommen'} hinzu.`,
                    `Switching plans changes access for ${switched} play ${switched === 1 ? 'area' : 'areas'}. ${shift.lost.length} ${shift.lost.length === 1 ? 'loses' : 'lose'} coverage and ${shift.added.length} ${shift.added.length === 1 ? 'gains' : 'gain'} it.`,
                  )
                : t(
                    'Beide Pläne erreichen hier dieselben Spielflächen.',
                    'Both plans reach the same play areas here.',
                  )}
            </p>
            <table>
              {(!berlin || p.k !== 5) && (
                <caption>
                  {p.scope} · {p.k} {t('Brunnen', 'sites')}
                </caption>
              )}
              <thead>
                <tr>
                  <th>Plan</th>
                  <th>{t('Zusätzliche Spielflächen', 'Extra play areas')}</th>
                  <th>{t('Davon warm', 'Of these, hot')}</th>
                </tr>
              </thead>
              <tbody>
                {(['reach', 'balance'] as const).map((key) => {
                  const result = model.catalogue!.plans[p.k][p.scope][key]
                  return (
                    <tr key={key}>
                      <th scope="row">{names[key]}</th>
                      <td>{result.total}</td>
                      <td>{result.warm}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <button onClick={() => p.go('compare', { from: 'reach', to: 'balance' })}>
              {berlin
                ? t('Beide Pläne vergleichen', 'Compare both plans')
                : t('Pläne vergleichen in ', 'Compare plans in ') + p.scope}
              <ArrowRight />
            </button>
          </section>
        </div>
        <details className="cityAllocation">
          <summary>
            {t(
              'Ein gemeinsamer Berlin-Plan · vorher und nachher',
              'One citywide plan · before and after',
            )}{' '}
            · {names[p.goal]} · {p.k}
          </summary>
          <table>
            <thead>
              <tr>
                <th>{t('Bezirk', 'District')}</th>
                <th>{t('Vorher', 'Before')}</th>
                <th>{t('Nachher', 'After')}</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(model.catalogue!.bases)
                .slice(1)
                .map(([district, [n, total]]) => {
                  const gains = evaluate(
                    model,
                    model.catalogue!.plans[p.k].Berlin[p.goal].ids,
                    'Berlin',
                  ).places.filter((s) => s.district === district).length
                  return (
                    <tr key={district}>
                      <th scope="row">{district}</th>
                      <td>
                        {n}/{total}
                      </td>
                      <td>
                        {n + gains}/{total}
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </details>
        <Review />
        <Districts />
        <div className="sourceNote">
          <p>
            {t(
              'StadtQuelle berechnet die Fußwege mit offenen Daten aus Berlin. Die fünf Standorte sind Vorschläge. Die Baubarkeit bleibt offen.',
              'StadtQuelle uses Berlin’s open data to estimate walking distances. The five sites are suggestions. Construction feasibility remains unknown.',
            )}
          </p>
          <button onClick={() => p.open('method')}>
            {t('Daten und Berechnung', 'Data and calculations')}
            <ArrowRight />
          </button>
        </div>
        <footer className="reuse">
          <span>{t('Datenabruf am 18.12.2026', 'Data retrieved 18 Dec 2026')}</span>
          <a href={t('./ergebnisse.html', './results.html')}>
            {t('Alle Ergebnisse', 'All results')}
          </a>
          <a href="https://github.com/amirm11248/stadtquelle-berlin">
            {t('Quellcode auf GitHub', 'Source on GitHub')}
          </a>
          <a href="./hinweise.txt">{t('Quellen und Lizenzen', 'Sources and licences')}</a>
        </footer>
      </div>
    </main>
  )
}

function Districts() {
  const { model, t, number, district, areaName, en } = usePlan()
  const rows = Object.entries(model.plans).map(([name, plans]) => {
    const sites = model.sites.filter((s) => local(s.district, name))
    const air = sites.filter((s) => s.air <= 300).length
    const walk = sites.filter((s) => !isNew(s.walk)).length
    return { name, total: sites.length, air, walk, extra: plans.reach.total }
  })
  const city = rows.find((row) => row.name === 'Berlin')!
  const districts = rows
    .filter((row) => row !== city)
    .sort((a, b) => b.walk / b.total - a.walk / a.total)
  const csv = [
    t(
      'Gebiet;Modellierte Flächen;Luftlinie bis 300 m;Fußweg bis 300 m;Zusätzlich mit fünf Brunnen (Reichweite)',
      'Area;Modelled play areas;Straight line up to 300 m;Walk up to 300 m;Additional with five fountains (Reach)',
    ),
    ...rows.map((r) => [r.name, r.total, r.air, r.walk, r.extra].join(';')),
  ]
    .map((row) => (en ? row.replaceAll(';', ',') : row))
    .join('\r\n')
  return (
    <section className="districtStudy" aria-labelledby="studyTitle">
      <div>
        <h2 id="studyTitle" tabIndex={-1}>
          {t('Wie nah ist Wasser in deinem Bezirk?', 'How close is water in your district?')}
        </h2>
        <p>
          {t(
            `Bei ${city.air} Spielflächen liegt ein Brunnen im Umkreis von 300 Metern. Nur ${city.walk} bleiben übrig, wenn der Fußweg zählt. Für ${city.air - city.walk} Flächen täuscht also die Nähe auf der Karte.`,
            `A fountain lies within a 300-metre radius of ${city.air} play areas. Only ${city.walk} qualify by walking distance. That leaves ${city.air - city.walk} where the map makes water look closer than it is.`,
          )}
        </p>
        <p>
          {t(
            'Die Balken zeigen den Anteil der untersuchten Spielflächen mit höchstens 300 Metern Fußweg. Die letzte Spalte zeigt, wie viele weitere Flächen fünf neue Brunnen im jeweiligen Gebiet erreichen könnten.',
            'Bars show the share of modelled play areas within a 300-metre walk. The last column shows how many more play areas five new fountains could serve in each area.',
          )}
        </p>
        <p>
          {t(
            'Wähle ein Gebiet für den Plan „Reichweite“. Jede Zeile ist ein eigener Plan mit fünf Brunnen. Die Zugewinne lassen sich daher nicht addieren.',
            'Choose an area to open its Reach plan. Each row has its own five fountains, so the gains cannot be added together.',
          )}
        </p>
        <a
          download={en ? 'districts.csv' : 'bezirke.csv'}
          href={'data:text/csv;charset=utf-8,%EF%BB%BF' + encodeURIComponent(csv)}
        >
          {t('Bezirksdaten als CSV', 'Download district CSV')}
        </a>
      </div>
      <table aria-labelledby="studyTitle">
        <thead>
          <tr>
            <th scope="col">{t('Gebiet', 'Area')}</th>
            <th scope="col" className="airCount">
              {t('Luftlinie', 'Direct')}
            </th>
            <th scope="col">{t('Zu Fuß', 'On foot')}</th>
            <th scope="col">{t('Anteil', 'Share')}</th>
            <th scope="col">{t('Zuwachs', 'Gain')}</th>
          </tr>
        </thead>
        <tbody>
          {[city, ...districts].map(({ name, total, air, walk, extra }) => {
            const pct = (100 * walk) / total
            return (
              <tr key={name}>
                <th scope="row">
                  <button onClick={() => district(name)}>
                    {areaName(name)}
                    <ArrowRight aria-hidden="true" />
                  </button>
                  <span className="mobileAir">
                    {t('Luftlinie', 'Direct')}: {air}
                  </span>
                </th>
                <td className="airCount">{air}</td>
                <td>
                  {walk} / {number(total)}
                </td>
                <td>
                  <span className="shareTrack" aria-hidden="true">
                    <i style={{ width: pct + '%' }} />
                  </span>
                  {pct.toLocaleString(en ? 'en-GB' : 'de-DE', {
                    maximumFractionDigits: 1,
                  })}{' '}
                  %
                </td>
                <td>+{extra}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}

function RoutePhoto({ air, walk }: { air: number; walk: number }) {
  const { t } = usePlan()
  const [direct, set] = useState(false)
  const path = pixels.map((pair) => pair.join(',')).join(' ')
  return (
    <figure className="routePhoto">
      <img
        src="./hagenower.jpg"
        width="1150"
        height="925"
        alt={t(
          'Luftbild am Hagenower Ring. Wohnhäuser liegen zwischen Spielfläche und Brunnen.',
          'Hagenower Ring aerial view. Residential buildings stand between the playground and fountain.',
        )}
      />
      <svg viewBox="0 0 460 370" aria-hidden="true">
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <line
            x1={pixels[0][0]}
            y1={pixels[0][1]}
            x2={pixels.at(-1)![0]}
            y2={pixels.at(-1)![1]}
            stroke="white"
            strokeWidth={direct ? 5 : 3}
            strokeDasharray="7 7"
          />
          {!direct && (
            <>
              <polyline points={path} stroke="#09253f" strokeWidth="9" />
              <polyline
                className="walkTrace"
                points={path}
                pathLength="1"
                stroke="#62ffde"
                strokeWidth="5"
              />
            </>
          )}
        </g>
        {[
          [pixels[0], t('Spielplatz', 'Playground')],
          [pixels.at(-1)!, t('Brunnen', 'Fountain')],
        ].map(([pair, label], i) => {
          const [x, y] = pair as number[]
          return (
            <g key={i} transform={`translate(${x} ${y})`}>
              <circle r="8" fill="#1548f5" stroke="white" strokeWidth="3" />
              <rect
                x={i ? -103 : -55}
                y={i ? -15 : -46}
                width={i ? 90 : 110}
                height="30"
                fill="white"
                rx="8"
              />
              <text
                x={i ? -58 : 0}
                y={i ? 5 : -26}
                fontSize="15"
                fontWeight="650"
                fill="#112444"
                textAnchor="middle"
              >
                {label}
              </text>
            </g>
          )
        })}
      </svg>
      <div role="group" aria-label={t('Strecke im Luftbild', 'Route on aerial image')}>
        <button aria-pressed={direct} onClick={() => set(true)}>
          {t('Luftlinie', 'Direct')} · {air} m
        </button>
        <button aria-pressed={!direct} onClick={() => set(false)}>
          {t('Modellweg', 'Model route')} · {walk} m
        </button>
      </div>
    </figure>
  )
}

function Review() {
  const { model, t, number } = usePlan()
  const { reach, homes } = model.plans.Berlin
  return (
    <section className="fieldReview">
      <div>
        <h2>{t('Wo sollte Berlin zuerst nachsehen?', 'Where should Berlin check first?')}</h2>
        <p>
          {t(
            'Prüfbeispiel Sewanstraße. Drei der fünf zusätzlich erreichten Flächen liegen nur rund 5 bis 13 Meter unter der Weggrenze. Schon ein versetzter Eingang könnte das Ergebnis ändern.',
            'Example for review · Sewanstraße. Three of its five additional play areas are only about 5 to 13 metres inside the walking limit. A different entrance could change the result.',
          )}
        </p>
        <a href={t('./pruefblatt.pdf', './briefing.pdf')} download>
          {t(
            'Fünf Standorte mit Prüfauftrag herunterladen (PDF)',
            'Download the five-site field brief (PDF)',
          )}
        </a>
      </div>
      <div>
        <h2>{t('Was ändert sich beim Ziel Wohnen?', 'What if residents come first?')}</h2>
        <p>
          {t(
            `Der Plan für ${reach.total} Spielflächen erreicht Wohnzellen mit ${number(reach.residents)} Menschen. Acht gleichwertige Varianten für Reichweite und Hitze unterscheiden sich bei der Wohnbevölkerung um bis zu 922 Menschen. Das Wohnziel erreicht ${number(homes.residents)} Menschen und ${homes.total} Flächen.`,
            `The ${reach.total}-area plan serves cells with ${number(reach.residents)} residents. Eight plans tied on reach and heat differ by up to 922 residents. Prioritising residents reaches ${number(homes.residents)} people and ${homes.total} play areas.`,
          )}
        </p>
        <a href="#ansicht=compare&von=reach&zu=homes" target="_blank" rel="noopener">
          {t('Reichweite und Wohnen vergleichen', 'Compare reach and residents')}
        </a>
      </div>
      <details>
        <summary>
          {t(
            'Was zeigt der Luftbildvergleich von 2025?',
            'What can the 2025 aerial imagery tell us?',
          )}
        </summary>
        <p>
          {t(
            'Am Hagenower Ring und am Upstallweg kreuzt die Luftlinie Gebäude. Am Hagenower Ring sind nördlich der Häuser auch Wege sichtbar. Ob sie eine zugängliche Abkürzung bieten, bleibt offen. Die 528 Meter gelten für das verwendete Netz.',
            'The direct lines at Hagenower Ring and Upstallweg cross buildings. Paths north of the houses at Hagenower Ring might offer a shortcut. Their accessibility remains unknown. The 528 metres refer to the modelled network.',
          )}
        </p>
        <p>
          {t(
            'Für alle fünf Vorschläge wurden je 120 × 120 Meter im Luftbild betrachtet. An der Waldstraße und am Spektegrünzug sind Wegachsen sichtbar. An der Friedenstraße, Krautstraße und Sewanstraße erschweren Schatten oder Baumkronen die Beurteilung. Die Bildprüfung bestätigt weder Durchgänge noch Betrieb oder Baurecht.',
            'We inspected a 120 × 120 metre aerial view around each of the five proposed sites. Paths are visible at Waldstraße and Spektegrünzug. Shadows or trees obscure parts of Friedenstraße, Krautstraße and Sewanstraße. Imagery cannot confirm public access, fountain operation or permission to build.',
          )}
        </p>
        <a href="https://daten.berlin.de/datensaetze/digitale-farbige-orthophotos-2025-dop20rgbi-wms-6529de5a">
          Geoportal Berlin · DOP20RGBI 2025 · DL-DE-Zero 2.0
        </a>
      </details>
    </section>
  )
}
