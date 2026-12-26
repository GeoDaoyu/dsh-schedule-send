/** Pure wall-clock helpers shared by the picker, its trigger and the report bar. */

const pad2 = value => String(value).padStart(2, '0')

/* Asia/Shanghai has been UTC+8 without DST since 1991; the pricing rule is
   defined on that wall clock. */
const BEIJING_OFFSET_MS = 8 * 60 * 60 * 1000

export const clockText = date => `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
export const isoDate = date => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
export const isoTime = date => `${clockText(date)}:${pad2(date.getSeconds())}`

/** Resolve one wall-clock time to its next future occurrence. */
export function nextOccurrence(hour, minute, now) {
  const target = new Date(now.getTime())
  target.setHours(hour, minute, 0, 0)
  if (target.getTime() <= now.getTime()) target.setDate(target.getDate() + 1)
  return target
}

/** Resolve one Beijing wall-clock time to its next future instant. */
export function nextBeijingOccurrence(hour, minute, now) {
  const shifted = new Date(now.getTime() + BEIJING_OFFSET_MS)
  const target = Date.UTC(
    shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate(),
    hour, minute, 0, 0,
  ) - BEIJING_OFFSET_MS
  return new Date(target <= now.getTime() ? target + 86400000 : target)
}

/** Resolve an `<input type="time">` value to its next future occurrence. */
export function fromTimeInput(value, now) {
  const parts = /^(\d{1,2}):(\d{2})/.exec(value || '')
  if (parts === null) return undefined
  return nextOccurrence(Number(parts[1]), Number(parts[2]), now)
}

/** Today / tomorrow / month-day for one target, in the active locale. */
export function dayWord(date, now, t) {
  const startOfDay = value => {
    const copy = new Date(value.getTime())
    copy.setHours(0, 0, 0, 0)
    return copy.getTime()
  }
  const days = Math.round((startOfDay(date) - startOfDay(now)) / 86400000)
  if (days === 0) return t('picker.today')
  if (days === 1) return t('picker.tomorrow')
  return `${date.getMonth() + 1}/${date.getDate()}`
}

/** "今天 12:00" — the form used by the picker and the report bar. */
export function whenText(at, now, t) {
  return `${dayWord(at, now, t)} ${clockText(at)}`
}

/** The IANA zone the chosen wall-clock time is interpreted in. */
export function zoneName() {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    return typeof zone === 'string' && zone !== '' ? zone : 'UTC'
  } catch (_error) {
    return 'UTC'
  }
}

/** A 120-character-safe task title taken from the draft's first line. */
export function taskTitle(text) {
  const firstLine = text.split('\n').map(line => line.trim()).find(line => line !== '') || ''
  const compact = firstLine.replace(/\s+/g, ' ')
  if (compact === '') return 'Scheduled message'
  return compact.length > 60 ? `${compact.slice(0, 60)}…` : compact
}

/** The next 12:00 or 18:00 on the Beijing clock, the off-peak starts on workdays. */
export function nextOffPeakStart(now) {
  const noon = nextBeijingOccurrence(12, 0, now)
  const evening = nextBeijingOccurrence(18, 0, now)
  return noon.getTime() <= evening.getTime() ? noon : evening
}
