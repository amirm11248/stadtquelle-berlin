import { useEffect, useMemo, useState } from 'react'
import { districtData, rings } from './Map'
import { usePlan } from './state'
import type { Point } from './model'

// Local equirectangular view at Berlin's latitude. Leader lines move labels only.
const xy = ([x, y]: Point) => [(x - 13.07) * 920, (52.7 - y) * 1510] as Point
export function PrintMap() {
  const { model, ids, t } = usePlan()
  const [outline, set] = useState('')
  useEffect(() => {
    districtData
      .then(([borders]) =>
        set(
          Object.values(borders)
            .flatMap(rings)
            .map(
              (r) =>
                'M' +
                r
                  .map((p) =>
                    xy(p)
                      .map((n) => n.toFixed(2))
                      .join(','),
                  )
                  .join('L') +
                'Z',
            )
            .join(''),
        ),
      )
      .catch(() => set(''))
  }, [])
  const marks = useMemo(() => {
    const used: Point[] = []
    return ids.map((id, i) => {
      const [x, y] = xy(model.sites[id].tap)
      let a = x,
        b = y - 17
      for (let j = 0; j < 600 && used.some(([u, v]) => Math.hypot(u - a, v - b) < 25); j++) {
        a = x + Math.sin(j * 2.4) * (17 + j / 5)
        b = y + Math.cos(j * 2.4) * (17 + j / 5)
      }
      used.push([a, b])
      return { x, y, a, b, id, i }
    })
  }, [ids, model])
  if (!outline) return null
  return (
    <section className="printMap">
      <h3>{t('Prüfpunkte in Berlin', 'Proposed sites in Berlin')}</h3>
      <svg
        role="img"
        aria-label={t('Lage der nummerierten Prüfstandorte', 'Locations of numbered proposals')}
        viewBox="0 0 680 600"
      >
        <path d={outline} fill="#eef3fc" fillRule="evenodd" stroke="#90a5c1" />
        {marks.map(({ id, x, y, a, b }) => (
          <g key={id}>
            <path d={'M' + x + ',' + y + 'L' + a + ',' + b} stroke="#143063" />
            <circle cx={x} cy={y} r={3.5} fill="#143063" />
          </g>
        ))}
        {marks.map(({ id, i, a, b }) => (
          <g key={id}>
            <circle cx={a} cy={b} r="11" fill="#1746de" />
            <text x={a} y={b + 4} fontSize={12} fontWeight={650} fill="white" textAnchor="middle">
              {i + 1}
            </text>
          </g>
        ))}
        <text x="20" y="46" fontSize="18">
          ↑ N
        </text>
      </svg>
      <p>
        {t(
          'Punkt = Modellkoordinate. Nummern entsprechen den Tabellenzeilen. Bezirksgrenzen nach ALKIS, vereinfacht.',
          'Dots mark model coordinates. Numbers refer to table rows. Simplified ALKIS district boundaries.',
        )}
      </p>
      <p>
        {t(
          'Gerechtigkeit und Mit Abstand halten mindestens 80 % der maximalen Reichweite. MSS 3–4 bezeichnet Quartiere mit niedrigem oder sehr niedrigem Status. Bei Mit Abstand zählen neue Wege bis 280 m bei festem Bestand bis 300 m.',
          'Equity and Margin retain at least 80% of maximum reach. MSS 3–4 denotes low or very low status neighbourhoods. Margin counts new routes up to 280 m with existing coverage fixed at 300 m.',
        )}
      </p>
      <p>
        {t(
          'Offen bleiben insbesondere Grundstücksrechte, Genehmigung, barrierefreier Zugang und Wartung.',
          'Land rights, permits, accessible entrances and maintenance arrangements remain unknown.',
        )}
      </p>
    </section>
  )
}
