import type { PointerEvent } from 'react'

const clamp = (value: number) => Math.max(-1, Math.min(1, value))

function move(event: PointerEvent<HTMLSpanElement>) {
  if (event.pointerType === 'touch') return
  const target = event.currentTarget
  const { left, top, width, height } = target.getBoundingClientRect()
  if (!width || !height) return

  // Measure the unmoving hit area, never the animated visual.
  const x = clamp((event.clientX - left - width / 2) / (width / 2))
  const y = clamp((event.clientY - top - height / 2) / (height / 2))
  target.dataset.magneticActive = ''
  target.style.setProperty('--magnet-x', `${x * 7}px`)
  target.style.setProperty('--magnet-y', `${y * 7}px`)
  target.style.setProperty('--magnet-tilt', `${x * 8}deg`)
}

function reset(event: PointerEvent<HTMLSpanElement>) {
  const target = event.currentTarget
  delete target.dataset.magneticActive
  for (const property of ['--magnet-x', '--magnet-y', '--magnet-tilt']) {
    target.style.removeProperty(property)
  }
}

export const magneticHover = {
  onPointerEnter: move,
  onPointerMove: move,
  onPointerLeave: reset,
  onPointerCancel: reset,
}
