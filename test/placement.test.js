import test from 'node:test'
import assert from 'node:assert/strict'
import { placeTimePanel } from '../src/client/lib/placement.js'

test('opens above a composer trigger when the panel fits there', () => {
  const trigger = { left: 100, right: 300, top: 700, bottom: 728 }
  assert.deepEqual(
    placeTimePanel(trigger, { width: 272, height: 300 }, { width: 1000, height: 800 }),
    { top: 394, left: 100, maxHeight: 682 },
  )
})

test('opens below when only below has room', () => {
  const trigger = { left: 20, right: 200, top: 20, bottom: 48 }
  assert.deepEqual(
    placeTimePanel(trigger, { width: 272, height: 200 }, { width: 800, height: 600 }),
    { top: 54, left: 20, maxHeight: 534 },
  )
})

test('end-aligns the panel near the right edge', () => {
  const trigger = { left: 300, right: 380, top: 700, bottom: 728 }
  assert.equal(
    placeTimePanel(trigger, { width: 272, height: 300 }, { width: 400, height: 800 }).left,
    108,
  )
})

test('uses the larger side when neither side fits the whole panel', () => {
  const trigger = { left: 20, right: 220, top: 100, bottom: 128 }
  assert.deepEqual(
    placeTimePanel(trigger, { width: 272, height: 200 }, { width: 300, height: 300 }),
    { top: 134, left: 12, maxHeight: 154 },
  )
})
