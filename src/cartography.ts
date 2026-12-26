import { fetchJSON, type Point } from './model'
import { labels } from './labels'
type Label = [string, number, number, number, number]
type Shapes = Record<string, Path2D>
const day = {
  ground: '#eff2f6',
  land: '#e2e5e9',
  dots: '#c5ccd3',
  meadow: '#bee1ce',
  grass: '#8fc3ac',
  track: '#d7dde3',
  lane: '#ffffffdb',
  city: '#edeef3',
  industry: '#e5e6ec',
  rail: '#dadde3',
  green: '#e0ebe3',
  park: '#b6dcb7',
  forest: '#a4ceac',
  foot: '#ffffff',
  roadEdge: '#dcdee4',
  mainEdge: '#d3d4d8',
  water: '#70bdff',
  outline: '#899aa7',
  main: '#fff',
  road: '#fff',
}
const night = {
  ground: '#101520',
  land: '#242f42',
  dots: '#44506a',
  meadow: '#204339',
  grass: '#36635b',
  track: '#293547',
  lane: '#405269',
  city: '#1c2838',
  industry: '#222c3c',
  rail: '#303a49',
  green: '#193536',
  park: '#20433f',
  forest: '#214942',
  foot: '#334354',
  roadEdge: '#1a2331',
  mainEdge: '#1c2836',
  water: '#25629e',
  outline: '#60748b',
  main: '#52667e',
  road: '#43556a',
}
const tiles = new Map<string, Promise<{ shapes: Shapes; names: Label[] }>>()
const index = fetchJSON<string[]>('tiles/index.json').then((keys) => new Set(keys))
index.catch(() => {})
function tile(key: string) {
  let pending = tiles.get(key)
  if (!pending) {
    pending = fetchJSON<Record<string, string | Label[]>>('tiles/' + key + '.json').then((data) => {
      const shapes: Shapes = {}
      for (const [k, path] of Object.entries(data))
        if (typeof path === 'string') shapes[k] = new Path2D(path)
      return { shapes, names: (data.names || []) as Label[] }
    })
    tiles.set(key, pending)
    if (tiles.size > 72) tiles.delete(tiles.keys().next().value!)
  }
  return pending
}

// Work in 256-pixel Web Mercator tiles. The screen is printed at twice CSS resolution.
export async function renderTile(
  canvas: HTMLCanvasElement,
  z: number,
  col: number,
  row: number,
  dark: boolean,
) {
  const ctx = canvas.getContext('2d')!
  const palette = dark ? night : day
  const source = z < 13 ? 10 : 13,
    factor = 2 ** (z - source),
    span = 256 * factor
  const keys = await index
  const matrix = z <= 11
  function fillPattern(ink: string, r: number) {
    const stamp = document.createElement('canvas')
    stamp.width = stamp.height = 8
    const c = stamp.getContext('2d')!
    c.beginPath()
    c.arc(4, 4, r * 2, 0, Math.PI * 2)
    c.fillStyle = ink
    c.fill()
    const pattern = ctx.createPattern(stamp, 'repeat')!
    pattern.setTransform(new DOMMatrix().scale(4096 / span))
    return pattern
  }
  ctx.fillStyle = palette.ground
  ctx.fillRect(0, 0, 512, 512)
  // The atlas grid stays aligned with tile boundaries when panning.
  if (matrix) {
    ctx.fillStyle = dark ? '#bce9e311' : '#77869e12'
    for (let i = 0; i < 512; i += 128) {
      ctx.fillRect(i, 0, 1, 512)
      ctx.fillRect(0, i, 512, 1)
    }
  }
  for (let x = Math.floor(col / factor); x < Math.ceil((col + 1) / factor); x++) {
    for (let y = Math.floor(row / factor); y < Math.ceil((row + 1) / factor); y++) {
      const key = [source, x, y].join('-')
      if (!keys.has(key)) continue
      const { shapes: p } = await tile(key)
      ctx.save()
      ctx.scale(2, 2)
      ctx.translate(x * span - col * 256, y * span - row * 256)
      ctx.beginPath()
      ctx.rect(0, 0, span, span)
      ctx.clip()
      ctx.scale(span / 8192, span / 8192)
      const stroke = (k: string, color: string, w: number) => {
        if (!p[k] || !w) return
        ctx.strokeStyle = color
        ctx.lineWidth = (w * 8192) / span
        ctx.stroke(p[k])
      }
      const fill = (k: string, color: string | CanvasPattern) => {
        if (!p[k]) return
        ctx.fillStyle = color
        ctx.fill(p[k], 'evenodd')
      }
      const u = 2 ** (z - 12)
      ctx.lineJoin = ctx.lineCap = 'round'
      fill('berlin', palette.land)
      if (matrix) {
        fill('berlin', fillPattern(palette.dots, 0.62))
        for (const k of ['green', 'forest', 'park']) {
          fill(k, palette.meadow)
          fill(k, fillPattern(palette.grass, 0.73))
        }
        fill('rail', palette.track)
        stroke('road', palette.lane, 0.85)
        stroke('main', palette.main, 1.85)
      } else {
        fill('city', palette.city)
        fill('industry', palette.industry)
        fill('rail', palette.rail)
        fill('green', palette.green)
        fill('park', palette.park)
        fill('forest', palette.forest)
        stroke('forest', palette.forest, 0.48)
        stroke('park', palette.park, 0.36)
        if (z >= 13) stroke('foot', palette.foot, 0.72 + Math.min(3, 0.16 * u))
        const w = 0.95 + Math.sqrt(u) * 1.3
        stroke('road', palette.roadEdge, w + 0.65)
        stroke('main', palette.mainEdge, w * 1.6 + 0.8)
        stroke('road', palette.road, w)
        stroke('main', palette.main, w * 1.6)
      }
      fill('lake', palette.water)
      stroke('lake', palette.water, matrix ? 1.1 : 0.7)
      if (z >= 14) {
        const w = 0.95 + Math.sqrt(u) * 1.3
        stroke('road', palette.road, w)
        stroke('main', palette.main, w * 1.6)
      }
      stroke('berlin', palette.outline, 1.05)
      ctx.restore()
    }
  }
}

export const world = ([x, y]: Point): Point => [
  (x + 180) / 360,
  0.5 - Math.asinh(Math.tan((y * Math.PI) / 180)) / (2 * Math.PI),
]
export const unproject = ([x, y]: Point): Point => [
  x * 360 - 180,
  (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI,
]
export type View = { center: Point; zoom: number; width: number; height: number }
export function projection(v: View) {
  const [a, b] = world(v.center),
    scale = 256 * 2 ** v.zoom
  return (point: Point): Point => {
    const [x, y] = world(point)
    return [(x - a) * scale + v.width / 2, (y - b) * scale + v.height / 2]
  }
}

export async function streetNames(v: View) {
  if (v.zoom < 14) return []
  const [x, y] = world(v.center),
    span = 256 * 2 ** v.zoom
  const pending: Promise<Label[]>[] = []
  const keys = await index
  for (let a = Math.floor((x - v.width / 2 / span) * 8192); a <= (x + v.width / 2 / span) * 8192; a++) {
    for (
      let b = Math.floor((y - v.height / 2 / span) * 8192);
      b <= (y + v.height / 2 / span) * 8192;
      b++
    ) {
      const k = '13-' + a + '-' + b
      if (keys.has(k)) pending.push(tile(k).then((t) => t.names))
    }
  }
  return (await Promise.all(pending)).flat().sort((a, b) => b[4] - a[4])
}
export function drawNames(
  ctx: CanvasRenderingContext2D,
  v: View,
  excluded: Point[],
  streets: Label[],
  dark: boolean,
) {
  const project = projection(v)
  const used = excluded.map(([x, y]) => [x - 23, y - 35, x + 23, y + 21])
  function write(txt: string, x: number, y: number, major: boolean, street = false, rotation = 0) {
    const city = txt === 'Berlin'
    const font = city ? 20 : street ? 11 : major ? 12.6 : 11
    ctx.font =
      (street ? '500 ' : city ? '790 ' : major ? '700 ' : '600 ') +
      font +
      'px "Geist Variable", sans-serif'
    ctx.letterSpacing = city ? '2.2px' : street ? '0px' : major ? '0px' : '0.2px'
    const text = city ? txt.toUpperCase() : txt
    const w = ctx.measureText(text).width / 2 + 6
    const h = font * 0.82 + (street ? 5 : 3)
    const r = (rotation * Math.PI) / 180
    const dx = Math.abs(w * Math.cos(r)) + Math.abs(h * Math.sin(r))
    const dy = Math.abs(w * Math.sin(r)) + Math.abs(h * Math.cos(r))
    if (
      x < -dx ||
      x > v.width + dx ||
      y < -dy ||
      y > v.height + dy ||
      used.some(([l, t, a, b]) => x + dx > l && x - dx < a && y + dy > t && y - dy < b)
    )
      return
    used.push([x - dx, y - dy, x + dx, y + dy])
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(r)
    ctx.lineJoin = 'round'
    ctx.lineWidth = city ? 5 : 3.5
    ctx.strokeStyle = dark ? '#101b29f5' : '#ffffffef'
    ctx.fillStyle = dark
      ? major
        ? '#dfeafa'
        : '#bacbdc'
      : city
        ? '#1f2632'
        : major
          ? '#344256'
          : '#445067'
    ctx.strokeText(text, 0, 0)
    ctx.fillText(text, 0, 0)
    ctx.restore()
  }
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (v.zoom < 11.45) {
    const overview: [string, number, number][] = [
      ['Spandau', 13.177, 52.557],
      ['Reinickendorf', 13.305, 52.598],
      ['Pankow', 13.424, 52.593],
      ['Mitte', 13.377, 52.545],
      ['Lichtenberg', 13.51, 52.549],
      ['Neukölln', 13.455, 52.441],
      ['Friedrichshain', 13.46, 52.502],
      ['Kreuzberg', 13.393, 52.49],
      ['Charlottenburg', 13.286, 52.509],
      ['Steglitz', 13.302, 52.442],
      ['Tempelhof', 13.378, 52.43],
      ['Köpenick', 13.606, 52.443],
      ['Marzahn', 13.577, 52.529],
      ['Wilmersdorf', 13.281, 52.481],
      ['Zehlendorf', 13.228, 52.422],
      ['Treptow', 13.515, 52.46],
      ['Schöneberg', 13.35, 52.474],
      ['Hellersdorf', 13.608, 52.555],
    ]
    overview.forEach(([text, x, y], i) => {
      if ((v.width > 520 || v.zoom >= 11) && (v.zoom >= 10 || i < 13))
        write(text, ...project([x, y]), true)
    })
  } else if (v.zoom < 14) {
    labels.forEach(([text, x, y, min = 9]) => {
      if (v.zoom < min || (text === 'Berlin' && v.zoom > 12.75)) return
      write(text, ...project([x, y]), min < 12 && v.zoom < 13.8)
    })
  }
  if (v.zoom >= 14) {
    const seen = new Set<string>()
    for (const [name, x, y, a] of streets) {
      if (seen.has(name) || !name || name === '-' || name.length > 48) continue
      const [px, py] = project([x, y])
      if (px < 0 || py < 0 || px > v.width || py > v.height) continue
      write(name, px, py, false, true, a)
      seen.add(name)
    }
  }
  ctx.restore()
}
