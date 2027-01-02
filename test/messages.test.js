import test from 'node:test'
import assert from 'node:assert/strict'
import { messages } from '../src/client/messages.js'

test('zh and en dictionaries stay in sync', () => {
  assert.deepEqual(Object.keys(messages.zh).sort(), Object.keys(messages.en).sort())
  for (const dictionary of Object.values(messages)) {
    for (const [key, value] of Object.entries(dictionary)) {
      assert.equal(typeof value, 'string', key)
      assert.notEqual(value.trim(), '', key)
    }
  }
})

test('both languages explain the empty-draft status', () => {
  assert.ok(messages.zh['picker.noContent'])
  assert.ok(messages.en['picker.noContent'])
})
