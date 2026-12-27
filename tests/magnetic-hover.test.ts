import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { PointerEvent } from 'react'
import { magneticHover } from '../src/lib/magnetic-hover'

function fixture() {
  const properties = new Map<string, string>()
  const dataset: Record<string, string> = {}
  const target = {
    dataset,
    getBoundingClientRect: () => ({ left: 100, top: 50, width: 40, height: 40 }),
    style: {
      setProperty: (name: string, value: string) => properties.set(name, value),
      removeProperty: (name: string) => properties.delete(name),
    },
  }
  const event = (clientX: number, clientY: number, pointerType = 'mouse') =>
    ({ currentTarget: target, clientX, clientY, pointerType }) as unknown as PointerEvent<HTMLSpanElement>
  return { properties, dataset, event }
}

test('numbered dots follow the cursor within a bounded range and return on leave', () => {
  const { properties, dataset, event } = fixture()
  magneticHover.onPointerEnter(event(120, 70))
  assert.equal(properties.get('--magnet-x'), '0px')
  assert.equal(properties.get('--magnet-y'), '0px')
  assert.equal(dataset.magneticActive, '')

  magneticHover.onPointerMove(event(140, 50))
  assert.equal(properties.get('--magnet-x'), '7px')
  assert.equal(properties.get('--magnet-y'), '-7px')
  assert.equal(properties.get('--magnet-tilt'), '8deg')

  magneticHover.onPointerMove(event(0, 1000))
  assert.equal(properties.get('--magnet-x'), '-7px')
  assert.equal(properties.get('--magnet-y'), '7px')
  magneticHover.onPointerLeave(event(0, 1000))
  assert.equal(properties.size, 0)
  assert.equal(dataset.magneticActive, undefined)
})

test('touch does not trigger a magnetic hover and cancellation clears it', () => {
  const { properties, dataset, event } = fixture()
  magneticHover.onPointerEnter(event(140, 90, 'touch'))
  assert.equal(properties.size, 0)
  assert.equal(dataset.magneticActive, undefined)
  magneticHover.onPointerEnter(event(140, 90))
  magneticHover.onPointerCancel(event(140, 90))
  assert.equal(properties.size, 0)
  assert.equal(dataset.magneticActive, undefined)
})
