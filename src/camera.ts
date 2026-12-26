import type { RasterTileSource } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { renderTile, unproject, world, type View } from './cartography'
import type { Point } from './model'
export interface Camera {
  set(center: Point, zoom: number): void
  adjust(delta: number): void
  remove(): void
  resize(): void
  appearance(dark: boolean): void
}
export function fit(points: Point[], width: number, height: number, pad: number, max = 16.5) {
  const coordinates = points.map(world)
  const xs = coordinates.map((p) => p[0]),
    ys = coordinates.map((p) => p[1])
  const x = Math.min(...xs),
    y = Math.min(...ys),
    w = Math.max(...xs) - x,
    h = Math.max(...ys) - y
  const zoom = Math.log2(
    Math.min(Math.max(100, width - pad * 2) / w, Math.max(90, height - pad * 2) / h) / 256,
  )
  return { center: unproject([x + w / 2, y + h / 2]), zoom: Math.min(max, Math.max(8, zoom)) }
}
let registered = false
export async function setupCamera(
  el: HTMLElement,
  change: (v: View) => void,
  failure: () => void,
): Promise<Camera> {
  let dark = window.kiezSettings.read().dark
  const tiles = () => ['kiez://' + (dark ? 'dark' : 'light') + '/{z}/{x}/{y}']
  const ground = () => (dark ? '#101520' : '#eff2f6')
  const center: Point = [13.408, 52.505]
  const probe = document.createElement('canvas').getContext('webgl2')
  if (probe) {
    probe.getExtension('WEBGL_lose_context')?.loseContext()
    try {
      const gl = await import('maplibre-gl')
      await import('maplibre-gl/dist/maplibre-gl.css')
      if (!registered) {
        gl.setWorkerUrl(workerUrl)
        gl.addProtocol('kiez', async ({ url }) => {
          const [mode, ...xyz] = url.slice(7).split('/')
          const [z, x, y] = xyz.map(Number)
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = 512
          await renderTile(canvas, z, x, y, mode === 'dark')
          return { data: await createImageBitmap(canvas) }
        })
        registered = true
      }
      const map = new gl.Map({
        container: el,
        center,
        zoom: 9,
        minZoom: 7,
        maxZoom: 17,
        style: {
          version: 8,
          sources: {
            berlin: {
              type: 'raster',
              tiles: tiles(),
              tileSize: 256,
              minzoom: 8,
              maxzoom: 18,
            },
          },
          layers: [
            { id: 'floor', type: 'background', paint: { 'background-color': ground() } },
            { id: 'map', type: 'raster', source: 'berlin', paint: { 'raster-fade-duration': 0 } },
          ],
        },
        attributionControl: false,
        renderWorldCopies: false,
        dragRotate: false,
        pitchWithRotate: false,
        maxPitch: 0,
        fadeDuration: 0,
      })
      map.touchZoomRotate.disableRotation()
      map.keyboard.disableRotation()
      const emit = () =>
        change({
          zoom: map.getZoom() + 1,
          center: map.getCenter().toArray() as Point,
          width: el.clientWidth,
          height: el.clientHeight,
        })
      map.on('move', emit)
      map.on('resize', emit)
      map.on('error', failure)
      let painted = dark
      const refresh = () => {
        if (painted === dark || !map.isStyleLoaded()) return
        const src = map.getSource<RasterTileSource>('berlin')
        if (!src) return
        painted = dark
        map.setPaintProperty('floor', 'background-color', ground())
        src.setTiles(tiles())
      }
      map.on('idle', refresh)
      return {
        appearance: (next) => {
          dark = next
          refresh()
        },
        set: (center, z) => {
          map.jumpTo({ center, zoom: z - 1 })
          emit()
        },
        adjust: (d) => map.zoomTo(map.getZoom() + d, { duration: 180 }),
        resize: () => {
          map.resize()
          emit()
        },
        remove: () => map.remove(),
      }
    } catch (error) {
      console.warn(error)
      el.replaceChildren()
    }
  }
  // Raster-only fallback for browsers without accelerated graphics.
  const L = await import('leaflet')
  await import('leaflet/dist/leaflet.css')
  const map = L.map(el, {
    zoomControl: false,
    attributionControl: false,
    zoomSnap: 0,
    zoomAnimation: false,
    fadeAnimation: false,
    minZoom: 8,
    maxZoom: 18,
  }).setView([center[1], center[0]], 10)
  class Berlin extends L.GridLayer {
    createTile(c: L.Coords, done: L.DoneCallback) {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 512
      renderTile(canvas, c.z, c.x, c.y, dark)
        .then(() => done(undefined, canvas))
        .catch((e) => {
          failure()
          done(e, canvas)
        })
      return canvas
    }
  }
  const baseLayer = new Berlin({ noWrap: true, updateWhenIdle: true }).addTo(map)
  const emit = () =>
    change({
      zoom: map.getZoom(),
      center: [map.getCenter().lng, map.getCenter().lat],
      width: el.clientWidth,
      height: el.clientHeight,
    })
  map.on('move resize', emit)
  return {
    appearance: (next) => {
      if (dark !== next) {
        dark = next
        baseLayer.redraw()
      }
    },
    set: ([x, y], z) => {
      map.setView([y, x], z, { animate: false })
      emit()
    },
    adjust: (d) => map.setZoom(map.getZoom() + d),
    resize: () => {
      map.invalidateSize()
      emit()
    },
    remove: () => map.remove(),
  }
}
