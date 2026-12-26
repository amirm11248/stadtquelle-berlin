import { ArrowRight, Map, Footprints, ArrowLeftRight } from 'lucide-react'
import { Berlin } from './Ink'
import { changes, evaluate, isNew, local } from './model'
import { usePlan } from './state'

export function Introduction() {
  const p = usePlan()
  const { t, model, names, number } = p
  const { reach } = model.plans.Berlin
  const covered = model.sites.filter((site) => !isNew(site.walk)).length
  const route =
    model.examples.find((e) => model.sites[e.id].name.includes('Hagenower Ring 54')) ??
    model.examples[0]
  const site = model.sites[route.id]
  const air = Math.round(site.air)
  const walk = Math.round(route.length)
  const berlin = p.scope === 'Berlin'
  const shift = changes(
    evaluate(model, p.plans.reach.ids, p.scope),
    evaluate(model, p.plans.balance.ids, p.scope),
  )
  const switched = shift.lost.length + shift.added.length
  return (
    <main className="welcome" id="planung" tabIndex={-1}>
      <div className="cover">
        <div className="welcomeWidth">
          <h1>
            {t(
              'Wo helfen fünf neue Trinkbrunnen in Berlin am meisten?',
              'Where would five new drinking fountains help Berlin most?',
            )}
          </h1>
          <p>
            {t(
              `Im Sommermodell haben ${covered} von ${number(model.sites.length)} Berliner Spielflächen einen Trinkbrunnen in höchstens 300 Metern Fußweg. Fünf neue Brunnen könnten bis zu ${reach.total} weitere Flächen erreichen. Wo würdest du sie aufstellen?`,
              `Only ${covered} of the ${number(model.sites.length)} Berlin play areas in our summer model are within a 300-metre walk of a drinking fountain. Five new fountains could bring water that close to ${reach.total} more play areas. Choose your own sites on the map.`,
            )}
          </p>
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
          <Berlin />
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
                `Am ${site.name.split(' 54')[0]} in ${site.district} scheint der Brunnen nah. Im Wegenetz ist die Strecke zum selben Brunnen mehr als doppelt so lang wie die Luftlinie.`,
                `At ${site.name.split(' 54')[0]} in ${site.district}, the fountain looks close to the playground. The walking route tells a different story.`,
              )}
            </p>
            <div className="distances">
              {[
                [t('Luftlinie', 'Straight line'), air],
                [t('Fußweg', 'Walking route'), walk],
              ].map(([label, distance]) => (
                <div key={label}>
                  {label}
                  <span>
                    <i style={{ width: (Number(distance) / walk) * 100 + '%' }} />
                  </span>
                  <b>{distance} m</b>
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
              {!berlin && <caption>{p.scope}</caption>}
              <thead>
                <tr>
                  <th>Plan</th>
                  <th>{t('Zusätzliche Spielflächen', 'Extra play areas')}</th>
                  <th>{t('Davon warm', 'Of these, hot')}</th>
                </tr>
              </thead>
              <tbody>
                {(['reach', 'balance'] as const).map((key) => {
                  const result = p.plans[key]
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
        <Districts />
        <div className="sourceNote">
          <p>
            {t(
              'StadtQuelle berechnet die Fußwege mit offenen Daten aus Berlin. Die fünf Standorte sind Vorschläge. Ob dort Brunnen gebaut werden können, muss vor Ort geprüft werden.',
              'StadtQuelle uses Berlin’s open data to estimate walking distances. The five sites are suggestions. Each needs a visit to check whether a fountain can be built there.',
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
