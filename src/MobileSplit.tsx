import { useRef } from 'react'
import { ChevronUp, ChevronDown, Rows2 } from 'lucide-react'
import { usePlan, type Sheet } from './state'

const levels: Sheet[] = ['list', 'split', 'map']
export function MobileSplit() {
  const { sheet, setSheet, mode, own, k, t } = usePlan()
  const start = useRef(0)
  const move = (level: Sheet) => setSheet(sheet === level ? 'split' : level)
  return (
    <div className="splitBar">
      <button
        aria-label={t('Karte vergrößern oder verkleinern', 'Expand or shrink map')}
        aria-pressed={sheet === 'map'}
        onClick={() => move('map')}
      >
        <ChevronDown />
        {t('Karte', 'Map')}
      </button>
      <button
        className="handle"
        aria-label={
          t('Karte und Liste zusammen anzeigen', 'Show map and list together') +
          (mode === 'edit' ? ' · ' + own.length + ' / ' + k : '')
        }
        aria-pressed={sheet === 'split'}
        onPointerDown={(e) => {
          start.current = e.clientY
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerUp={(e) => {
          const delta = e.clientY - start.current
          if (Math.abs(delta) > 25)
            setSheet(levels[Math.max(0, Math.min(2, levels.indexOf(sheet) + Math.sign(delta)))])
        }}
        onClick={(e) => {
          if (!e.detail || Math.abs(e.clientY - start.current) <= 25) setSheet('split')
        }}
      >
        <span className="grip" />
        {mode === 'edit' ? (
          <span>
            {own.length} / {k}
          </span>
        ) : (
          <Rows2 />
        )}
      </button>
      <button aria-pressed={sheet === 'list'} onClick={() => move('list')}>
        {mode === 'compare'
          ? t('Vergleich', 'Comparison')
          : mode === 'example'
            ? t('Weg', 'Route')
            : t('Liste', 'List')}
        <ChevronUp />
      </button>
    </div>
  )
}
