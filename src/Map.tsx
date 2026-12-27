import { useEffect, useLayoutEffect, useRef, useState, useMemo, type PointerEvent } from 'react'
import {
  ChevronDown,
  Layers,
  MapPin,
  Plus,
  Minus,
  Scan,
  Footprints,
  Info,
  Check,
  X,
} from 'lucide-react'
import { Popover } from 'radix-ui'
import { fit, setupCamera, type Camera } from './camera'
import { drawNames, projection, streetNames, type View } from './cartography'
import { walkLabel, fetchJSON, hot, pretty, type Point, type Group, type Site } from './model'
import { layerKeys } from './links'
import { usePlan } from './state'
import { magneticHover } from './lib/magnetic-hover'

type Borders = Record<
  string,
  { type: 'Polygon' | 'MultiPolygon'; coordinates: Point[][] | Point[][][] }
>
type Routes = Record<string, Point[]>[]
type Hit = { xy: Point; name: string; action?: () => void; kind?: Group; members?: Site[] }
type Symbol = { xy: Point; id: number; offset: Point }

const colors = { same: '#334661', lost: '#d3461d', added: '#047e61' }
const symbols = { same: '=', lost: '−', added: '+' }
export const districtData = Promise.all([
  fetchJSON<Borders>('districts.json'),
  fetchJSON<Routes>('paths.json'),
])
districtData.catch(() => {})
export function rings(b: Borders[string]) {
  return b.type === 'Polygon' ? (b.coordinates as Point[][]) : (b.coordinates as Point[][][]).flat()
}
const city: Point[] = [
  [13.085, 52.679],
  [13.768, 52.337],
]
function spread(markers: Symbol[], width: number, height: number) {
  for (let turn = 0; turn < (markers.length > 10 ? 60 : 15); turn++) {
    markers.forEach((m, i) => {
      for (let j = 0; j < i; j++) {
        const a = markers[j],
          dx = m.offset[0] - a.offset[0],
          dy = m.offset[1] - a.offset[1]
        const d = Math.hypot(dx, dy),
          gap = (width < 600 ? 41 : 46) - d
        if (gap <= 0) continue
        const fixX = d < 1 ? gap * 0.49 : (dx * gap) / (2 * d),
          fixY = d < 1 ? 0 : (dy * gap) / (2 * d)
        m.offset[0] += fixX
        m.offset[1] += fixY
        a.offset[0] -= fixX
        a.offset[1] -= fixY
      }
      if (m.xy[0] >= 0 && m.xy[1] >= 0 && m.xy[0] < width && m.xy[1] < height) {
        m.offset[0] = Math.max(20, Math.min(width - 20, m.offset[0]))
        m.offset[1] = Math.max(width < 600 ? 92 : 86, Math.min(height - 22, m.offset[1]))
      }
    })
  }
  return markers
}
export function MapView() {
  const p = usePlan()
  const { scope, mode, focus, model, route, target, group, highlight, ids, localSites, reset } = p
  const root = useRef<HTMLDivElement>(null),
    overlay = useRef<HTMLCanvasElement>(null)
  const [view, setView] = useState<View>({
    center: [13.409, 52.506],
    zoom: 10,
    width: 0,
    height: 0,
  })
  const [camera, setCamera] = useState<Camera>()
  const [geo, setGeo] = useState<[Borders, Routes]>()
  const { layers, frame, restore, t, areaName, layerNames, changeNames, dark } = p
  const blue = dark ? '#79a8ff' : '#164bfb'
  const [squares, grid] = useState<Point[][]>()
  useEffect(() => {
    if (layers.cells && !squares)
      fetchJSON<Point[][]>('squares.json')
        .then(grid)
        .catch(() => fail(true))
  }, [layers.cells, squares])
  const [failed, fail] = useState(false)
  const [tip, show] = useState<Hit | null>(null)
  useEffect(() => show(null), [scope, mode, focus, group, ids, layers, t])
  const [streets, place] = useState<Awaited<ReturnType<typeof streetNames>>>([])
  const hits = useRef<Hit[]>([])
  const lastTap = useRef({ x: -20, y: -20, at: 0 })
  const start = useRef<Point>([0, 0])
  const point = useMemo(() => projection(view), [view])
  const markers = useMemo(
    () =>
      spread(
        (mode === 'compare' || mode === 'example' ? [] : ids).map((id) => {
          const xy = point(model.sites[id].tap)
          // Keep the cell pattern visible around its true anchor.
          const side = xy[0] < view.width / 2 ? -1 : 1
          const dx =
            layers.cells &&
            (view.zoom > 11.4 || (mode === 'map' && p.goal === 'homes')) &&
            xy[0] > 0 &&
            xy[0] < view.width
              ? side * (view.width < 530 ? 31 : 46)
              : 0
          return { xy, id, offset: [xy[0] + dx, xy[1]] as Point }
        }),
        view.width,
        view.height,
      ),
    [mode, ids, model, point, view, layers.cells, p.goal],
  )

  useEffect(() => {
    let live = true,
      cam: Camera | undefined
    const el = root.current!
    districtData
      .then((data) => {
        if (live) setGeo(data)
      })
      .catch((err) => {
        console.warn(err)
        fail(true)
      })
    setupCamera(
      el,
      (v) => {
        if (live) {
          if (v.width && v.height) frame.current = { center: v.center, zoom: v.zoom }
          setView(v)
          show(null)
        }
      },
      () => fail(true),
    )
      .then((c) => {
        if (!live) {
          c.remove()
          return
        }
        c.resize()
        cam = c
        setCamera(c)
      })
      .catch((err) => {
        console.warn(err)
        fail(true)
      })
    const resize = new ResizeObserver(() => cam?.resize())
    resize.observe(el)
    return () => {
      live = false
      resize.disconnect()
      cam?.remove()
    }
  }, [])
  useEffect(() => {
    let live = true
    const tick = setTimeout(
      () =>
        streetNames(view)
          .then((names) => {
            if (live) place(names)
          })
          .catch((err) => {
            console.warn(err)
            fail(true)
          }),
      75,
    )
    return () => {
      live = false
      clearTimeout(tick)
    }
  }, [view])
  const { width, height, zoom } = view
  useEffect(() => {
    camera?.appearance(dark)
    const el = root.current
    const interactive =
      el?.querySelector('canvas.maplibregl-canvas') ??
      el?.querySelector('.leaflet-map-pane')?.parentElement
    interactive?.setAttribute(
      'aria-label',
      t(
        'Karte von Berlin. Mit den Pfeiltasten verschieben.',
        'Berlin map. Use the arrow keys to pan.',
      ),
    )
  }, [camera, dark, t])
  const example = mode === 'example'
  useLayoutEffect(() => {
    if (!camera || !width || !height || !geo) return
    if (restore.current) {
      const initial = restore.current
      restore.current = null
      camera.set(initial.center, initial.zoom)
      return
    }
    let points = scope === 'Berlin' ? city : rings(geo[0][scope]).flat()
    let pad = width < 530 ? 23 : Math.min(height * 0.115, 89)
    let max = 14
    if (example) {
      const s = model.sites[route.id]
      points = [...route.path, s.point, model.water[s.airTap].point]
      pad = width < 500 ? 64 : 112
      max = 17.5
    } else if (target) {
      points = focus === null ? [target.point] : [target.point, model.sites[focus].tap]
      pad = width < 530 ? 70 : 118
      max = focus === null ? 16 : 17.5
    } else if (focus !== null) {
      const s = model.sites[focus]
      points = [s.tap, ...s.reach.filter(([, d]) => d <= 300).map(([k]) => model.sites[k].point)]
      pad = width < 500 ? 66 : 117
      max = 16.5
    }
    const housingOverview = mode === 'map' && p.goal === 'homes' && focus === null && !target
    if (housingOverview) {
      points = [
        ...ids.map((i) => model.sites[i].tap),
        ...Array.from(p.result.cells, (j) => model.cells[j][2]),
      ]
      pad = width < 530 ? 64 : 112
      max = 15
    }
    const small = width < 760 && height < 540
    const loc =
      small && !example && focus === null && !target
        ? fit(
            points,
            width - (housingOverview ? 60 : 26),
            height - (housingOverview ? 144 : 86),
            7,
            max,
          )
        : fit(points, width, height, pad, max)
    if (small && !example && focus === null && !target)
      loc.center[0] += (11 * 360) / (256 * 2 ** loc.zoom)
    camera.set(loc.center, loc.zoom)
  }, [
    scope,
    reset,
    focus,
    route,
    example,
    camera,
    geo,
    width,
    height,
    model,
    target,
    mode,
    p.goal,
    p.k,
  ])
  useLayoutEffect(() => {
    const canvas = overlay.current
    if (!canvas || !width || !height || !geo) return
    const [districts, paths] = geo
    const dpr = Math.min(3, Math.max(2, Math.ceil(devicePixelRatio)))
    if (canvas.width !== width * dpr) canvas.width = width * dpr
    if (canvas.height !== height * dpr) canvas.height = height * dpr
    const c = canvas.getContext('2d')!
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.clearRect(0, 0, width, height)
    c.lineJoin = 'round'
    c.lineCap = 'round'
    const hit: Hit[] = []
    function line(xy: Point[], color: string, w: number, dash: number[] = []) {
      if (!xy.length) return
      c.beginPath()
      c.moveTo(...xy[0])
      xy.slice(1).forEach((pt) => c.lineTo(...pt))
      c.strokeStyle = color
      c.lineWidth = w
      c.setLineDash(dash)
      c.stroke()
      c.setLineDash([])
    }
    function dot([x, y]: Point, r: number, color: string, w = 1) {
      c.beginPath()
      c.arc(x, y, r, 0, Math.PI * 2)
      c.fillStyle = color
      c.fill()
      if (w) {
        c.strokeStyle = dark ? '#152030' : 'white'
        c.lineWidth = w
        c.stroke()
      }
    }
    function label([x, y]: Point, text: string) {
      c.save()
      c.font = 'bold 14px "Geist Variable",sans-serif'
      c.fillStyle = '#fff'
      c.textBaseline = 'middle'
      c.textAlign = 'center'
      c.fillText(text, x, y + 0.5)
      c.restore()
    }
    if (layers.border || scope !== 'Berlin') {
      for (const [name, b] of Object.entries(districts)) {
        const active = name === scope
        if (!layers.border && !active) continue
        for (const ring of rings(b))
          line(
            ring.map(point),
            active ? blue : '#74808b99',
            active ? 2 : 0.78,
            active ? [] : [3, 4],
          )
      }
    }
    if (!example && scope !== 'Berlin') {
      c.beginPath()
      c.rect(0, 0, width, height)
      for (const ring of rings(districts[scope])) {
        c.moveTo(...point(ring[0]))
        for (const coord of ring) c.lineTo(...point(coord))
        c.closePath()
      }
      c.fillStyle = dark ? '#09111bd0' : '#eff2f69c'
      c.fill('evenodd')
    }
    const canPick = mode === 'edit' && focus === null && ids.length < p.k
    if (layers.cells && !example && mode !== 'compare' && squares) {
      for (const j of p.result.cells) {
        const cell = squares[j].map(point)
        if (zoom < 13) {
          dot(point(model.cells[j][2]), 3.4, dark ? '#d7a2ff' : '#7c3dac', 0.8)
          continue
        }
        c.beginPath()
        c.moveTo(...cell[0])
        cell.slice(1).forEach((pt) => c.lineTo(...pt))
        c.closePath()
        c.fillStyle = dark ? '#c088fa55' : '#8c40d33a'
        c.strokeStyle = dark ? '#d7a2ff' : '#7c3dac'
        c.lineWidth = 1
        c.fill()
        c.stroke()
        hit.push({
          xy: point(model.cells[j][2]),
          name: t(
            'Neu erreichte Wohnzelle · 100 × 100 m',
            'Newly served census cell · 100 × 100 m',
          ),
        })
      }
    }
    if (!example && (canPick || layers.play || layers.heat)) {
      for (const s of localSites) {
        if (canPick && ids.includes(s.id)) continue
        const xy = point(canPick ? s.tap : s.point)
        if (xy[0] < 0 || xy[0] > width || xy[1] < 0 || xy[1] > height) continue
        const temp = layers.heat && hot(s)
        if (!canPick && !layers.play && !temp) continue
        const radius = zoom < 11.5 ? (width < 520 ? 1.65 : 2.3) : zoom < 14 ? 4 : 6.5
        if (temp) {
          c.beginPath()
          c.moveTo(xy[0], xy[1] - radius * 1.35)
          c.lineTo(xy[0] + radius * 1.25, xy[1] + radius)
          c.lineTo(xy[0] - radius * 1.25, xy[1] + radius)
          c.closePath()
          c.fillStyle = dark ? '#ff8b55' : '#d5501f'
          c.fill()
        } else
          dot(
            xy,
            radius,
            dark ? (canPick ? '#e7ebff' : '#bbc4da') : canPick ? '#2a3361' : '#596275',
            0.8,
          )
        hit.push({
          xy,
          name: s.name + (temp ? t(' · warm', ' · hot') : ''),
          action: canPick ? () => p.add(s.id) : undefined,
        })
      }
    }
    if (layers.water && !example) {
      for (const f of model.water) {
        const xy = point(f.point)
        const r = zoom < 11 ? (width < 520 ? 1.8 : 2.45) : zoom < 13 ? 3.5 : 5.2
        dot(
          xy,
          r,
          canPick || mode === 'compare'
            ? dark
              ? '#536f90'
              : '#a4b9d8'
            : dark
              ? '#80b1ff'
              : '#5080a4',
          zoom < 11 ? 0.9 : 1.4,
        )
        if (!canPick)
          hit.push({ xy, name: t('Bestandsbrunnen · ', 'Existing fountain · ') + f.name })
      }
    }
    if (!example && mode !== 'compare' && focus === null && zoom >= 12) {
      for (const s of p.result.places) {
        const xy = point(s.point)
        dot(xy, zoom >= 14 ? 6 : 4, dark ? '#41dfbb' : '#057762', 1.8)
        hit.push({ xy, name: s.name + t(' · neu erreicht', ' · newly served') })
      }
    }
    if (mode !== 'compare') {
      const reserved = markers.flatMap((s) => [s.offset, s.xy])
      if (example)
        reserved.push(
          point(model.sites[route.id].point),
          point(model.water[model.sites[route.id].airTap].point),
        )
      drawNames(c, view, reserved, streets, dark)
    }
    if (example) {
      const s = model.sites[route.id],
        f = model.water[s.airTap]
      const via = [s.point, ...route.path, f.point].map(point)
      line(via, dark ? '#101b2c' : '#fff', 8)
      line(via, blue, 4.5)
      line([point(s.point), point(f.point)], dark ? '#f5f7fb' : '#222a37', 2.4, [6, 6])
      for (const pt of [s.tap, f.tap]) dot(point(pt), 4, '#ffb109', 1.5)
      dot(point(s.point), 13, '#19202e', 2)
      label(point(s.point), 'A')
      dot(point(f.point), 13, '#164bfb', 2)
      label(point(f.point), 'B')
    } else if (mode === 'compare') {
      const clusters: Hit[] = []
      for (const kind of ['same', 'lost', 'added'] as Group[]) {
        if (group && group !== kind) continue
        for (const s of p.diff[kind]) {
          const xy = point(s.point)
          if (xy[0] < -20 || xy[0] > width + 20 || xy[1] < -20 || xy[1] > height + 20) continue
          const match = clusters.find(
            (h) => h.kind === kind && Math.hypot(h.xy[0] - xy[0], h.xy[1] - xy[1]) < 24,
          )
          if (match) match.members!.push(s)
          else clusters.push({ kind, members: [s], xy, name: changeNames[kind] })
        }
      }
      // Separate different categories without losing their actual geographic anchor.
      const badges = spread(
        clusters.map((h, id) => ({ id, xy: h.xy, offset: [...h.xy] as Point })),
        width,
        height,
      )
      drawNames(
        c,
        view,
        badges.map((m) => m.offset),
        streets,
        dark,
      )
      for (const { id, xy: anchor, offset } of badges) {
        const h = clusters[id]
        if (Math.hypot(anchor[0] - offset[0], anchor[1] - offset[1]) > 5) {
          line([anchor, offset], colors[h.kind!], 1.3)
          dot(anchor, 2.4, colors[h.kind!])
        }
        h.xy = offset
        const { kind, xy, members } = h
        const a = members!
        const symbol = symbols[kind!]
        h.name = h.name + ' · ' + a.map((s) => pretty(s)).join(', ')
        h.action = () => {
          p.selectGroup(kind!)
          p.locate(null)
          if (a.length === 1) p.locate(a[0])
          else if (camera) {
            const close = fit(
              a.map((s) => s.point),
              width,
              height,
              width < 530 ? 70 : 120,
              17,
            )
            camera.set(close.center, close.zoom)
            show(null)
          }
        }
        dot(xy, a.length > 1 ? 16 : 11, colors[kind!], 2)
        label(xy, symbol + (a.length > 1 ? a.length : ''))
        hit.push(h)
      }
    } else if (focus !== null) {
      const s = model.sites[focus]
      for (const [j, d] of s.reach) {
        if (d > 300 || !p.result.areas.has(j)) continue
        const endpoint = model.sites[j]
        const list = [s.tap, ...(paths[focus][j] ?? []), endpoint.tap].map(point)
        line(list, dark ? '#101b2c' : 'white', 6)
        line(list, blue, 3.2)
        line([point(endpoint.tap), point(endpoint.point)], blue, 2, [3, 3])
        const xy = point(endpoint.point)
        dot(xy, 7, dark ? '#41dfbb' : '#06836b', 2)
        hit.push({ xy, name: endpoint.name + ' · ' + walkLabel(d) + ' m' })
      }
    }
    if (target || (highlight !== null && canPick)) {
      const xy = point(target ? target.point : model.sites[highlight!].tap)
      dot(xy, 14, '#174afa32', 1.5)
      dot(xy, 6, blue, 2)
    }
    for (const m of markers) {
      const delta = Math.hypot(m.xy[0] - m.offset[0], m.xy[1] - m.offset[1])
      if (delta > 8) {
        line([m.xy, m.offset], blue, 1.4)
        dot(m.xy, 3.8, blue)
      }
    }
    hits.current = hit
  }, [view, p, geo, layers, markers, streets, point, squares, camera])
  function pointer(e: PointerEvent<HTMLElement>, clicked = false) {
    if (!(e.target as HTMLElement).closest('.base')) return
    const box = e.currentTarget.getBoundingClientRect(),
      x = e.clientX - box.left,
      y = e.clientY - box.top
    if (clicked && Math.hypot(x - start.current[0], y - start.current[1]) > 5) return
    if (e.buttons && !clicked) return
    let best: Hit | null = null
    let distance = Infinity
    const radius = e.pointerType === 'touch' ? 21 : mode === 'compare' ? 17 : 8
    for (const h of hits.current) {
      const d = Math.hypot(h.xy[0] - x, h.xy[1] - y)
      if (d > radius || (best?.action && !h.action)) continue
      if (d < distance || (h.action && !best?.action)) {
        distance = d
        best = h
      }
    }
    show(best)
    if (clicked && best?.action) {
      const last = lastTap.current
      if (performance.now() - last.at < 420 && Math.hypot(last.x - x, last.y - y) < 12) return
      lastTap.current = { x, y, at: performance.now() }
      best.action()
    }
  }
  const scale = (40075016.7 * Math.cos((view.center[1] * Math.PI) / 180)) / (256 * 2 ** zoom)
  const meters =
    [10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10].find((d) => d / scale < 106) ?? 10
  return (
    <section
      className="map"
      aria-label={t('Interaktive Berlin-Karte', 'Interactive Berlin map')}
      onPointerDown={(e) => {
        const b = e.currentTarget.getBoundingClientRect()
        start.current = [e.clientX - b.left, e.clientY - b.top]
      }}
      onPointerMove={(e) => pointer(e)}
      onPointerUp={(e) => pointer(e, true)}
      onPointerLeave={() => show(null)}
    >
      <div ref={root} className={'base ' + (tip?.action ? 'pick' : '')} />
      <canvas className="overlay" ref={overlay} aria-hidden="true" />
      {width > 0 &&
        markers.map(({ offset: [x, y], id }, i) => (
          <button
            key={id}
            type="button"
            tabIndex={x < 0 || y < 0 || x > width || y > height ? -1 : 0}
            className={'marker ' + (highlight === id || focus === id ? 'active' : '')}
            aria-label={t('Standort ', 'Site ') + (i + 1) + ' · ' + pretty(model.sites[id])}
            style={{ left: x, top: y }}
            onMouseEnter={() => p.hover(id)}
            onMouseLeave={() => p.hover(null)}
            onClick={() => p.inspect(focus === id ? null : id)}
          >
            <span className="markerHit" {...magneticHover}>
              <span className="markerGlyph">{i + 1}</span>
            </span>
            {(highlight === id || (focus === null && ids.length <= 5)) && (
              <strong
                aria-hidden
                className="pinName"
                style={{
                  left: Math.max(100 - x, Math.min(0, width - x - 100)) + 22,
                  top: y < 100 ? 52 : -54,
                }}
              >
                {pretty(model.sites[id])}
              </strong>
            )}
          </button>
        ))}
      {tip && (
        <div
          className="mapTip"
          style={{
            left: Math.max(110, Math.min(width - 110, tip.xy[0])),
            top: Math.max(126, tip.xy[1] - 16),
          }}
        >
          {tip.name}
        </div>
      )}
      <div className="mapTools">
        {!example && (
          <label className="tool scope">
            <MapPin />
            <span>{areaName(scope)}</span>
            <ChevronDown />
            <select
              value={scope}
              aria-label={t('Gebiet wählen', 'Choose area')}
              onChange={(e) => p.district(e.target.value)}
            >
              {Object.keys(model.plans).map((k) => (
                <option key={k} value={k}>
                  {areaName(k)}
                </option>
              ))}
            </select>
          </label>
        )}
        <button
          title={t(
            'Luftlinie und Fußweg vergleichen',
            'Compare straight-line and walking distances',
          )}
          className="tool distance"
          onClick={() => (example ? p.go('map') : p.go('example'))}
        >
          <Footprints />
          {example ? t('Zurück zur Planung', 'Back to planning') : t('Warum 300 m?', 'Why 300 m?')}
          {!example && <Info />}
        </button>
        {!example && (
          <Popover.Root>
            <Popover.Trigger asChild>
              <button className="tool layers" aria-label={t('Ebenen', 'Layers')}>
                <Layers />
                <span>{t('Ebenen', 'Layers')}</span>
              </button>
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content className="layerMenu" align="end" sideOffset={7}>
                <div className="row">
                  <strong>{t('Kartenebenen', 'Map layers')}</strong>
                  <Popover.Close aria-label={t('Schließen', 'Close')} className="icon">
                    <X />
                  </Popover.Close>
                </div>
                {layerKeys
                  .filter((k) => mode !== 'compare' || k !== 'cells')
                  .map((k) => (
                    <label key={k}>
                      <input
                        type="checkbox"
                        checked={layers[k]}
                        onChange={() => p.patch({ layers: { ...layers, [k]: !layers[k] } })}
                      />
                      <span>{layers[k] && <Check />}</span>
                      {layerNames[k]}
                    </label>
                  ))}
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        )}
      </div>
      <div className="zoomControls">
        <div>
          <button aria-label={t('Vergrößern', 'Zoom in')} onClick={() => camera?.adjust(1)}>
            <Plus />
          </button>
          <button aria-label={t('Verkleinern', 'Zoom out')} onClick={() => camera?.adjust(-1)}>
            <Minus />
          </button>
        </div>
        <button
          aria-label={t('Kartenausschnitt zurücksetzen', 'Reset map view')}
          title={t('Kartenausschnitt zurücksetzen', 'Reset map view')}
          onClick={p.overview}
        >
          <Scan />
        </button>
      </div>
      {failed && (
        <div role="alert" className="mapError">
          {t(
            'Die Karte konnte nicht vollständig geladen werden. Die Standortliste bleibt verfügbar.',
            'Parts of the map could not be loaded. The site list is still available.',
          )}{' '}
          <button onClick={() => location.reload()}>{t('Erneut versuchen', 'Try again')}</button>
        </div>
      )}
      <div className="bottomMap">
        <div className="legend">
          {example ? (
            <>
              <span>
                <i className="solid" />
                {t('Modellweg', 'Walking route')}
              </span>
              <span>
                <i className="dash" />
                {t('Luftlinie', 'Straight line')}
              </span>
              <span>
                <i className="entry" />
                {t('Anschluss', 'Connection')}
              </span>
            </>
          ) : mode === 'compare' ? (
            (Object.keys(changeNames) as Group[]).map((k) => (
              <button
                key={k}
                aria-pressed={group === k}
                onClick={() => {
                  p.selectGroup(k === group ? null : k)
                  p.overview()
                }}
              >
                <b style={{ background: colors[k] }}>{symbols[k]}</b>
                {changeNames[k]}
              </button>
            ))
          ) : (
            <>
              <span>
                <b>1</b>
                {mode === 'edit' ? t('Meine Orte', 'My sites') : t('Vorschläge', 'Proposals')}
              </span>
              {layers.water && (
                <span>
                  <i />
                  {t('Bestand', 'Existing')}
                </span>
              )}
              {(layers.play || (mode === 'edit' && ids.length < p.k && focus === null)) && (
                <span>
                  <i className="play" />
                  {mode === 'edit' && ids.length < p.k && focus === null
                    ? t('Wählbar', 'Available')
                    : t('Spielflächen', 'Play areas')}
                </span>
              )}
              {(focus !== null || (zoom >= 12 && p.result.total > 0)) && (
                <span>
                  <i className="reached" />
                  {t('Neu erreicht', 'Newly served')}
                </span>
              )}
              {layers.cells && (
                <span>
                  <i className="cell" />
                  {t('Wohnzellen', 'Census cells')}
                </span>
              )}
              {layers.heat && (
                <span>
                  <i className="heat" />
                  {t('Warm', 'Hot')}
                </span>
              )}
            </>
          )}
        </div>
        <div className="scale" style={{ width: meters / scale }}>
          {meters >= 1000 ? meters / 1000 + ' km' : meters + ' m'}
        </div>
      </div>
      <button className="credit" onClick={() => p.open('method')}>
        {t('Geoportal Berlin · Daten & Lizenzen', 'Geoportal Berlin · Data & licences')}
      </button>
    </section>
  )
}
