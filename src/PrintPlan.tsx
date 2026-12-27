import { PrintMap } from './PrintMap'
import { usePlan } from './state'
import { evaluate, isNew, pretty } from './model'
import './print.css'

export function PrintPlan() {
  const p = usePlan()
  if (p.home || p.mode === 'example' || !p.ids.length) return null
  const { t, number, percent, areaName, result, model, ids, scope, names, objective, current } = p
  // A fragment alone is treated as an internal PDF bookmark by Chromium.
  const printLink = (href: string) => {
    const dest = new URL(href, location.href)
    if (dest.searchParams.has('blatt')) dest.searchParams.delete('blatt')
    else dest.searchParams.set('blatt', '1')
    return dest.href
  }
  const base = p.localSites.filter((s) => !isNew(s.walk)).length
  const total = p.localSites.length
  return (
    <article className="printPlan">
      <div className="printBrand">
        StadtQuelle Berlin <span>{t('Sommermodell', 'Summer model')} · 18.12.2026</span>
      </div>
      <h2>
        {areaName(scope)} · {names[current]}
      </h2>
      <p>
        {t('Planungsziel', 'Goal')} · {names[objective]} &nbsp; / &nbsp; {ids.length}{' '}
        {t('von ', 'of ') + p.activeK + t(' Standorten', ' sites')} &nbsp; / &nbsp;{' '}
        {t('Fußweg bis 300 m', 'Walk up to 300 m')}
      </p>
      <div className="printStats">
        <div>
          <b>+{result.total}</b>
          {t('Spielflächen', 'Play areas')}
        </div>
        <div>
          <b>{result.warm}</b>
          {t('Davon warm', 'Of these, hot')}
        </div>
        <div>
          <b>{number(result.people)}</b>
          {t('Menschen zusätzlich', 'Additional residents')}
        </div>
      </div>
      <p>
        {t(
          `Von ${number(total)} untersuchten Spielflächen erreichen bisher ${base} einen Brunnen. Mit diesem Plan wären es ${base + result.total}. Anteil vorher und nachher · ${percent(base, total)} → ${percent(base + result.total, total)}.`,
          `Of ${number(total)} modelled play areas, ${base} are already served. This plan would serve ${base + result.total}, changing coverage from ${percent(base, total)} to ${percent(base + result.total, total)}.`,
        )}
      </p>
      <h3>{t('Welche Standorte kommen infrage?', 'Which sites could work?')}</h3>
      <table>
        <thead>
          <tr>
            {[
              t('Standort und Bezirk', 'Site and district'),
              'WGS84 (N, E)',
              t('Flächen', 'Areas'),
              t('Warm', 'Hot'),
              'MSS 3–4',
              '≤280 m',
              t('Menschen', 'Residents'),
            ].map((label) => (
              <th key={label} scope="col">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ids.map((id, i) => {
            const s = model.sites[id]
            const rest = evaluate(
              model,
              ids.filter((j) => id !== j),
              scope,
            )
            return (
              <tr key={id}>
                <th scope="row">
                  <a href={printLink(p.siteLink(id))}>
                    {i + 1}. {pretty(s)}
                  </a>
                  <small>
                    {s.tapDistrict} · {s.key}
                  </small>
                </th>
                <td>
                  {s.tap[1].toFixed(6)}
                  <br />
                  {s.tap[0].toFixed(6)}
                </td>
                <td>{result.total - rest.total}</td>
                <td>{result.warm - rest.warm}</td>
                <td>{result.E - rest.E}</td>
                <td>{result.Q - rest.Q}</td>
                <td>{number(result.people - rest.people)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p>
        {t(
          'Die Tabelle zeigt, was beim Wegfall eines Standorts verloren ginge. Die Gesamtsumme zählt auch gemeinsam versorgte Flächen und Wohnzellen, jeweils einmal.',
          'Rows show what would be lost if a site were removed. Totals also include shared play areas and residential cells, counting each once.',
        )}
      </p>
      {p.activeK === 5 && scope === 'Berlin' && current === 'reach' && (
        <>
          <h3>{t('Priorität für die Wegeprüfung', 'Priority for route checks')}</h3>
          <p>
            {t(
              'Zuerst Sewanstraße (5) prüfen. Die Wege vom Erieseering, von der Ontarioseestraße und der Dathepromenade messen im Modell 287, 292 und 295 m. Danach am Spektegrünzug (4) die zwei Wege über 280 m abgehen. An der Friedenstraße (1) und Krautstraße (2) öffentliche Durchgänge klären, an der Waldstraße (3) die freie Gehwegbreite prüfen.',
              'Start at Sewanstraße (5). Routes from Erieseering, Ontarioseestraße and Dathepromenade measure 287, 292 and 295 m in the model. Next, walk both routes over 280 m at Spektegrünzug (4). Verify public access at Friedenstraße (1) and Krautstraße (2), and clear pavement width at Waldstraße (3).',
            )}
          </p>
        </>
      )}
      <PrintMap />
      <h3>{t('Offene Fragen', 'Open questions')}</h3>
      <p>
        {t(
          'Wo liegt der tatsächliche Eingang? Ist der Weg frei und stufenlos? Wasseranschluss, Entwässerung, Zuständigkeit und Betrieb mit dem Bezirk und den Wasserbetrieben klären.',
          'Where is the actual entrance? Is the path open and step-free? Confirm water supply, drainage, responsibility and operation with the district and water utility.',
        )}
      </p>
      <p>
        {t(
          `Warm bedeutet mindestens 35 °C gefühlte Temperatur (PET) um 14 Uhr. Neue Flächen ohne eindeutigen Wert · ${result.missing}. Wohnbevölkerung nach Zellmitte im 100-m-Raster. Betrieb und Baubarkeit sind ungeprüft.`,
          `Hot means a modelled PET of at least 35 °C at 2 pm. Newly served areas without a clear value: ${result.missing}. Residents are estimated from 100 m cell centres. Operation and feasibility are unverified.`,
        )}
      </p>
      <p>
        C0 · {model.version} · MSS 12/2024 · {result.E}/{result.total}{' '}
        {t(
          'in Quartieren mit niedrigem oder sehr niedrigem Status',
          'in low or very low status neighbourhoods',
        )}{' '}
        ({result.unknown} ?) · {result.Q} ≤ 280 m.
      </p>
      <p>
        {t('Wege unabhängig nachgerechnet.', 'Routes independently recomputed.')}{' '}
        <a href="./evidence/aerial/index.html">
          {t('Luftbildprüfung 2025 · Stichprobe', '2025 aerial review · sample')}
        </a>
      </p>
      <div className="printSources">
        <a href={printLink(p.sharedUrl())}>
          {t('Interaktiven Plan öffnen', 'Open interactive plan')}
        </a>{' '}
        · <a href="./hinweise.txt">{t('Quellen und Lizenzen', 'Sources and licences')}</a>
        <br />
        StadtQuelle Berlin · CC BY 4.0 · Geoportal Berlin · DL-DE-Zero 2.0
        <br />
        Zensus 2022 © Statistische Ämter des Bundes und der Länder, 2024 · DL-DE/BY-2.0 ·{' '}
        {t('Berlin, eigene Berechnung', 'Berlin, own calculations')}
      </div>
    </article>
  )
}
