import test from 'node:test'
import assert from 'node:assert/strict'
import {
  clockText,
  dayWord,
  fromTimeInput,
  isoDate,
  isoTime,
  nextBeijingOccurrence,
  nextOccurrence,
  nextOffPeakStart,
  taskTitle,
  whenText,
  zoneName,
} from '../src/client/time.js'

const labels = {
  'picker.today': '今天',
  'picker.tomorrow': '明天',
}
const t = key => labels[key] ?? key

test('nextBeijingOccurrence uses the Beijing wall clock', () => {
  // 10:00 in Beijing is 02:00 UTC.
  const morning = new Date(Date.UTC(2026, 0, 1, 2, 0))
  assert.equal(nextBeijingOccurrence(12, 0, morning).toISOString(), '2026-01-01T04:00:00.000Z')
  // 12:00 in Beijing is exactly the target, so it moves to tomorrow.
  const noon = new Date(Date.UTC(2026, 0, 1, 4, 0))
  assert.equal(nextBeijingOccurrence(12, 0, noon).toISOString(), '2026-01-02T04:00:00.000Z')
})

test('nextOffPeakStart picks the next Beijing 12:00 or 18:00', () => {
  assert.equal(nextOffPeakStart(new Date(Date.UTC(2026, 0, 1, 2, 0))).toISOString(), '2026-01-01T04:00:00.000Z')
  assert.equal(nextOffPeakStart(new Date(Date.UTC(2026, 0, 1, 6, 0))).toISOString(), '2026-01-01T10:00:00.000Z')
  assert.equal(nextOffPeakStart(new Date(Date.UTC(2026, 0, 1, 11, 0))).toISOString(), '2026-01-02T04:00:00.000Z')
})

test('fromTimeInput resolves the next local occurrence', () => {
  const now = new Date(2026, 0, 1, 10, 0, 0, 0)
  const later = fromTimeInput('12:30', now)
  assert.equal(later.getDate(), 1)
  assert.equal(later.getHours(), 12)
  assert.equal(later.getMinutes(), 30)
  const passed = fromTimeInput('09:00', now)
  assert.equal(passed.getDate(), 2)
  assert.equal(passed.getHours(), 9)
  assert.equal(fromTimeInput('', now), undefined)
  assert.equal(fromTimeInput('not a time', now), undefined)
})

test('nextOccurrence moves a matching time to tomorrow', () => {
  const now = new Date(2026, 0, 1, 10, 0, 0, 0)
  assert.equal(nextOccurrence(10, 0, now).getDate(), 2)
})

test('dayWord and whenText use the active locale', () => {
  const now = new Date(2026, 0, 1, 10, 0, 0, 0)
  assert.equal(dayWord(new Date(2026, 0, 1, 18, 0), now, t), '今天')
  assert.equal(dayWord(new Date(2026, 0, 2, 1, 0), now, t), '明天')
  assert.equal(dayWord(new Date(2026, 0, 3, 1, 0), now, t), '1/3')
  assert.equal(whenText(new Date(2026, 0, 1, 18, 5), now, t), '今天 18:05')
  assert.equal(clockText(new Date(2026, 0, 1, 9, 5)), '09:05')
})

test('date formatting keeps the local wall clock', () => {
  const date = new Date(2026, 0, 2, 3, 4, 5)
  assert.equal(isoDate(date), '2026-01-02')
  assert.equal(isoTime(date), '03:04:05')
  assert.equal(typeof zoneName(), 'string')
  assert.notEqual(zoneName(), '')
})

test('taskTitle takes the first non-empty line and caps it at 60 characters', () => {
  assert.equal(taskTitle('  first line\nsecond'), 'first line')
  assert.equal(taskTitle(' \n\n  '), 'Scheduled message')
  assert.equal(taskTitle('a'.repeat(70)), `${'a'.repeat(60)}…`)
})
