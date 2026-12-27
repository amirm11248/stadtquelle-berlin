import { useEffect, useRef, useState } from 'react'
import { init, use } from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { SVGRenderer } from 'echarts/renderers'
import { usePlan } from './state'
import { coveredAreas, fetchJSON, residentCount, type Residential, type Model } from './model'
use([LineChart, GridComponent, TooltipComponent, SVGRenderer])
const radii = [200, 280, 300, 320, 400]
type Tables = Record<string, Record<string, Model['plans'][string]>>
type Series = { total: number[][]; people: number[][] }
export default function Sensitivity() {
  const p = usePlan(),
    ref = useRef<HTMLDivElement>(null)
  const [values, set] = useState<Series | null>()
  const [metric, select] = useState<'total' | 'people'>(
    p.objective === 'homes' ? 'people' : 'total',
  )
  const possible =
    p.activeK === 5 && p.ids.length === 5 && !['equity', 'robust'].includes(p.objective)
  const { objective, scope, ids, model, names, number, t, en, dark } = p
  useEffect(() => {
    let live = true
    Promise.all([fetchJSON<Tables>('radii.json'), fetchJSON<Residential>('residential.json')])
      .then(([data, grid]) => {
        if (!live) return
        const plans = radii.map((r) => data[scope][r][objective])
        const total = [radii.map((r) => coveredAreas(model, ids, scope, r).total)]
        const people = [radii.map((r) => residentCount(model, grid, ids, scope, r))]
        if (possible) {
          total.push(plans.map((v) => v.total))
          people.push(plans.map((v) => v.residents))
        }
        set({ total, people })
      })
      .catch(() => {
        if (live) set(null)
      })
    return () => {
      live = false
    }
  }, [model, ids, scope, objective, possible])
  const lines = values?.[metric]
  useEffect(() => {
    if (!lines || !ref.current) return
    const chart = init(ref.current, undefined, { renderer: 'svg' })
    chart.setOption({
      animation: false,
      color: dark ? ['#8db6ff', '#c6d2e3'] : ['#164bfb', '#6a7485'],
      textStyle: { color: dark ? '#cfdaed' : '#424e60' },
      grid: { top: 12, left: metric === 'people' ? 50 : 28, right: 26, bottom: 29 },
      tooltip: {
        trigger: 'axis',
        renderMode: 'richText',
        confine: true,
        valueFormatter: number,
        backgroundColor: dark ? '#202c3b' : '#ffffff',
        borderColor: dark ? '#546881' : '#d7e1ed',
        textStyle: { color: dark ? '#eef3fb' : '#273244' },
      },
      xAxis: {
        type: 'value',
        axisLine: { lineStyle: { color: dark ? '#9aaec9' : '#627087' } },
        splitLine: { lineStyle: { color: dark ? '#394759' : '#d7e1ed' } },
        axisTick: { show: false },
        min: 200,
        max: 400,
        interval: 50,
        axisLabel: {
          color: dark ? '#d6dfed' : '#3e4c61',
          formatter: '{value} m',
          hideOverlap: true,
        },
      },
      yAxis: {
        type: 'value',
        axisLine: { lineStyle: { color: dark ? '#9aaec9' : '#627087' } },
        splitLine: { lineStyle: { color: dark ? '#394759' : '#d7e1ed' } },
        axisTick: { show: false },
        min: 0,
        minInterval: 1,
        splitNumber: 3,
        axisLabel: { color: dark ? '#d6dfed' : '#3e4c61', formatter: number },
      },
      series: lines.map((data, i) => ({
        name: i ? t('Neu gewählt', 'Replanned') : t('Feste Punkte', 'Same sites'),
        type: 'line',
        symbol: i ? 'diamond' : 'circle',
        symbolSize: i ? 6 : 9,
        data: data.map((value, k) => [radii[k], value]),
        lineStyle: { type: i ? 'dashed' : 'solid', width: 2 },
      })),
    })
    const observer = new ResizeObserver(() => chart.resize())
    observer.observe(ref.current)
    return () => {
      observer.disconnect()
      chart.dispose()
    }
  }, [lines, metric, dark, t, names, number])
  if (values === undefined) return <p>{t('Vergleich wird geladen …', 'Loading comparison …')}</p>
  if (!lines)
    return <p>{t('Entfernungsvergleich nicht verfügbar.', 'Distance comparison unavailable.')}</p>
  return (
    <section>
      <h3>{t('Wie viel macht der Fußweg aus?', 'How much does walking distance matter?')}</h3>
      <div role="group" aria-label={t('Messgröße', 'Measure')} className="goals">
        <button aria-pressed={metric === 'total'} onClick={() => select('total')}>
          {t('Spielflächen', 'Play areas')}
        </button>
        <button aria-pressed={metric === 'people'} onClick={() => select('people')}>
          {t('Wohnbevölkerung', 'Residents')}
        </button>
      </div>
      <p>
        {en ? (
          <>
            The blue line shows the gains with the same sites.{' '}
            {possible && (
              <>The dashed line shows a new “{names[objective]}” plan for each distance. </>
            )}
            Longer walks also bring more places within reach of existing fountains.
          </>
        ) : (
          <>
            Blau zeigt den Zuwachs bei gleicher Standortwahl.{' '}
            {possible && (
              <>Gestrichelt siehst du die Auswahl für „{names[objective]}“ bei jeder Weggrenze. </>
            )}
            Je länger der Weg sein darf, desto mehr Orte erreichen auch die bestehenden Brunnen.
          </>
        )}
      </p>
      <div ref={ref} style={{ height: 165 }} aria-hidden="true" />
      <div
        className="tableWrap"
        tabIndex={0}
        role="region"
        aria-label={t('Werte nach Weggrenze', 'Results by walking distance')}
      >
        <table>
          <thead>
            <tr>
              <th>{t('Meter', 'Metres')}</th>
              {radii.map((r) => (
                <th key={r}>{r}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lines.map((line, i) => (
              <tr key={i}>
                <th>{i ? t('Neu gewählt', 'Replanned') : t('Feste Punkte', 'Same sites')}</th>
                {line.map((v, k) => (
                  <td key={k}>{number(v)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
