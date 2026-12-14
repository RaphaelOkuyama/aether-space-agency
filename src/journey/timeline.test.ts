import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cruise, locate, stopFor } from './timeline.ts'

const stops = [stopFor(0, 1000, 1000), stopFor(2000, 1000, 1000), stopFor(3000, 2500, 1000)]

test('holds on a panel centred in the viewport', () => {
  assert.deepEqual(locate(stops, 0), { from: 0, to: 0, t: 0 })
  assert.deepEqual(locate(stops, 2000), { from: 1, to: 1, t: 0 })
})

test('tall panels hold for their whole length', () => {
  assert.deepEqual(stops[2], { start: 3000, end: 4500 })
  assert.deepEqual(locate(stops, 4400), { from: 2, to: 2, t: 0 })
})

test('travels between panels and is continuous at both ends', () => {
  const middle = locate(stops, 1000)
  assert.deepEqual([middle.from, middle.to], [0, 1])
  assert.ok(Math.abs(middle.t - 0.5) < 1e-9)
  assert.ok(locate(stops, 61).t < 0.001)
  assert.ok(locate(stops, 1939).t > 0.999)
})

test('clamps past the last panel and on an empty page', () => {
  assert.deepEqual(locate(stops, 99999), { from: 2, to: 2, t: 0 })
  assert.deepEqual(locate([], 10), { from: 0, to: 0, t: 0 })
})

test('cruise covers the full range', () => {
  assert.equal(cruise(0), 0)
  assert.equal(cruise(1), 1)
  assert.equal(cruise(0.5), 0.5)
})
