/**
 * dsh-schedule-send — browser half.
 *
 * A clock control beside the mode selector picks a wall-clock time; choosing a
 * time immediately turns the current draft into a one-shot task on the official
 * @deepseek-ai/dsh-schedule service (`remote.schedule.create`), so nothing runs
 * until the chosen time and no model turn is spent registering it. The quick
 * pick is the next 12:00 or 18:00 on the Beijing clock, the two moments
 * DeepSeek's half-price window opens on workdays; it is displayed in the
 * browser's local time and scheduled as an ordinary IANA-zone instant.
 *
 * There is no confirmation step: the time button creates the task and clears
 * the draft in one click. A report bar above the composer then confirms the
 * created task and can be dismissed. The composer's own Send keeps its normal
 * meaning and runs immediately.
 *
 * Placement follows the public slot contract only:
 *   - `conversation.input.left`     composer tool row, new and existing sessions
 *   - `conversation.input.dock`     the result report above the card
 * Fixed overlays portal to the document body because the composer is their
 * containing block.
 */
window.__ModuleLoader__.load({
  id: 'dsh-schedule-send',
  factory(require) {
    const React = require('react')
    const { createPortal } = require('react-dom')
    const h = React.createElement
    const { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } = React

    const NAME = 'dsh-schedule-send'
    const NS = 'scheduleSend'
    const STYLE_TAG_ID = `${NAME}/styles.css`

    /* ---------------------------------------------------------------- copy */

    const zh = {
      trigger: '定时发送',
      'trigger.tooltip': '选一个时间，到点再发送输入框的内容',
      'picker.title': '定时发送',
      'picker.subtitle': '到点后把输入框内容作为消息发到当前会话',
      'picker.subtitleNew': '到点后新建一条会话，只发这段内容',
      'picker.today': '今天',
      'picker.tomorrow': '明天',
      'picker.other': '其他时间',
      'picker.use': '安排发送',
      'picker.resolved': '→ {when}',
      'picker.hint': '选好即创建任务并清空草稿；最远 24 小时',
      'trigger.needDraft': '先写下要发送的内容，再选时间',
      'picker.attachments': '附件不会随任务发送',
      'picker.busy': '正在安排…',
      'picker.failed': '创建失败，请重试',
      'picker.expired': '这个时间已经过了，重新选一个',
      'picker.quick': '谷时',
      'picker.quickHint': '谷时，价格是峰时的一半',
      'picker.quickLabel': '安排在 {when}，谷时',
      'bar.done': '已安排在 {day} {time} 发送',
      'bar.doneHint': '可在「自动化任务」里查看或取消',
      'bar.doneAttachments': '附件没有随任务发送',
      'bar.dismiss': '关闭',
    }

    const en = {
      trigger: 'Schedule send',
      'trigger.tooltip': 'Pick a time and send the composer text later',
      'picker.title': 'Schedule send',
      'picker.subtitle': 'Sends the text here at the chosen time',
      'picker.subtitleNew': 'Starts a new conversation with this text',
      'picker.today': 'Today',
      'picker.tomorrow': 'Tomorrow',
      'picker.other': 'Another time',
      'picker.use': 'Schedule',
      'picker.resolved': '→ {when}',
      'picker.hint': 'Choosing a time creates the task and clears the draft; up to 24h ahead',
      'trigger.needDraft': 'Write the message first, then pick a time',
      'picker.attachments': 'Attachments will not be included',
      'picker.busy': 'Scheduling…',
      'picker.failed': 'Could not schedule, please retry',
      'picker.expired': 'That time has passed, pick another',
      'picker.quick': 'Off-peak',
      'picker.quickHint': 'Off-peak, at half the peak price',
      'picker.quickLabel': 'Schedule for {when}, off-peak',
      'bar.done': 'Scheduled for {day} at {time}',
      'bar.doneHint': 'Manage or cancel it in Automation tasks',
      'bar.doneAttachments': 'Attachments were not included',
      'bar.dismiss': 'Dismiss',
    }

    /* -------------------------------------------------------------- styles */

    const STYLES = `
.dss-root { display: inline-flex; align-items: center; min-width: 0; }

.dss-trigger {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  min-width: 0;
  max-width: 190px;
  padding: 0 8px;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  white-space: nowrap;
  cursor: pointer;
}
@media (hover: hover) { .dss-trigger:hover { background: var(--dsw-alias-interactive-bg-hover); } }
.dss-trigger:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}
/* The composer row is a size container: the host's mode chips and the other
   composer plugins drop their labels at 460px, so this label collapses at the
   same point instead of pushing the row wider on a phone. */
@container (max-width: 460px) {
  .dss-trigger { justify-content: center; min-width: 28px; padding: 0 6px; }
  .dss-trigger-label { display: none; }
}
.dss-trigger-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.dss-glyph { flex: none; }

.dss-panel {
  position: fixed;
  z-index: 1100;
  isolation: isolate;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 272px;
  border-radius: var(--dsw-radius-lg);
  /* The sibling cards draw their edge with the host's 0.5px elevation stroke,
     but that stroke does not survive this panel's backdrop-filter surface on
     iOS. Draw the same 0.5px l4 edge as a real border and keep only the soft
     shadow layers in the elevation. */
  border: 0.5px solid var(--dsw-alias-border-l4);
  --dsw-elevation-stroke-color: transparent;
  box-shadow: var(--dsw-elevation-prominent);
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 13px;
  overflow: hidden;
}
.dss-panel-body {
  position: relative;
  z-index: 1;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1 1 auto;
  min-height: 0;
  padding: 12px;
  overflow-y: auto;
}
/* Same layers as the host permission menu (ui-primitives MenuSurface): the
   material paints the translucent menu fill, and the backing is the opaque
   page color behind it. The host shows that backing only for macOS native
   vibrancy; touch devices show it too so content cannot show through. */
.dss-material,
.dss-backing {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
}
.dss-material {
  z-index: -1;
  background: var(--dsw-menu-surface-fill);
  backdrop-filter: var(--dsw-menu-backdrop-filter);
}
.dss-backing {
  z-index: -2;
  display: none;
  background: var(--dsw-alias-bg-base);
}
@media (hover: none), (pointer: coarse) {
  .dss-backing { display: block; }
}
.dss-panel-title { font-size: 13px; font-weight: 600; line-height: 20px; }
.dss-panel-sub { margin-top: 2px; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.dss-presets { display: flex; }
.dss-preset {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border: 0;
  border-radius: 10px;
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  text-align: left;
  cursor: pointer;
}
@media (hover: hover) { .dss-preset:not(:disabled):hover { background: var(--dsw-alias-interactive-bg-hover-accent); } }
.dss-preset:disabled { opacity: 0.45; cursor: default; }
.dss-preset:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}
.dss-preset-time { font-size: 14px; font-weight: 600; line-height: 20px; font-variant-numeric: tabular-nums; }
.dss-preset-day { flex: 1; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.dss-preset-tag {
  flex: none;
  padding: 0 6px;
  border-radius: 999px;
  background: var(--dsw-alias-state-business-tertiary);
  color: var(--dsw-alias-state-business-primary);
  font-size: 11px;
  line-height: 18px;
}
.dss-sep { display: flex; align-items: center; gap: 8px; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.dss-sep::after { flex: 1; height: 0.5px; background: var(--dsw-alias-border-l2); content: ''; }
.dss-custom { display: flex; align-items: center; gap: 6px; }
.dss-time {
  box-sizing: border-box;
  flex: 1;
  min-width: 0;
  height: 32px;
  padding: 0 10px;
  border: 0.5px solid var(--dsw-alias-border-l4);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 13px;
}
.dss-time:disabled { opacity: 0.55; }
.dss-time:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
  border-color: var(--dsw-alias-state-business-primary);
}
.dss-use {
  flex: none;
  height: 32px;
  padding: 0 10px;
  border: 0;
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-label-primary);
  color: var(--dsw-alias-bg-layer-3);
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}
.dss-use:disabled { opacity: 0.4; cursor: default; }
.dss-use:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}
.dss-resolved { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; font-variant-numeric: tabular-nums; }
.dss-hint { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.dss-panel-warn { color: var(--dsw-alias-state-warn-label); font-size: 12px; line-height: 18px; }
.dss-panel-error { color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 18px; }

.dss-dock {
  box-sizing: border-box;
  width: calc(100% - var(--dsh-composer-side-clearance) - var(--dsh-composer-side-clearance) - var(--dsh-composer-dock-inset) - var(--dsh-composer-dock-inset) - var(--dsh-composer-dock-inset) - var(--dsh-composer-dock-inset));
  margin: 0 auto;
}
.dss-bar {
  position: relative;
  isolation: isolate;
  box-sizing: border-box;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  width: 100%;
  max-width: calc(var(--dsh-composer-card-max-width) - 4 * var(--dsh-composer-dock-inset));
  min-height: 36px;
  margin: 0 auto;
  padding: 4px 5px 4px 12px;
  border: 0;
  border-radius: var(--dsw-radius-md);
  /* Keep the report bar on the same card stroke as the picker and the
     DingTalk/git composer popovers. */
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l4);
  box-shadow: var(--dsw-elevation-panel);
}
.dss-bar::before {
  position: absolute;
  z-index: -1;
  inset: 0;
  border-radius: inherit;
  background: var(--dsw-menu-surface-fill);
  backdrop-filter: var(--dsw-menu-backdrop-filter);
  content: '';
  pointer-events: none;
}
.dss-bar::after {
  position: absolute;
  z-index: -2;
  inset: 0;
  border-radius: inherit;
  display: none;
  background: var(--dsw-alias-bg-base);
  content: '';
  pointer-events: none;
}
@media (hover: none), (pointer: coarse) {
  .dss-bar::after { display: block; }
}
.dss-bar-icon { display: inline-flex; flex: none; color: var(--dsw-alias-label-tertiary); }
.dss-bar-icon[data-state='done'] { color: var(--dsw-alias-state-success-primary); }
.dss-bar-label { flex: none; max-width: 100%; font-size: 13px; font-weight: 500; line-height: 24px; color: var(--dsw-alias-label-primary); }
.dss-bar-note { flex: 1; min-width: 72px; overflow: hidden; font-size: 12px; line-height: 20px; color: var(--dsw-alias-label-tertiary); text-overflow: ellipsis; white-space: nowrap; }
.dss-bar-actions { display: flex; flex: none; flex-wrap: wrap; align-items: center; gap: 6px; max-width: 100%; margin-left: auto; }

.dss-ghost {
  height: 28px;
  padding: 0 10px;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  cursor: pointer;
}
@media (hover: hover) { .dss-ghost:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); } }
.dss-ghost:disabled { opacity: 0.5; cursor: default; }
.dss-ghost:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}
`

    /* -------------------------------------------------------------- helpers */

    const pad2 = value => String(value).padStart(2, '0')
    /* Asia/Shanghai has been UTC+8 without DST since 1991; the pricing rule is
       defined on that wall clock. */
    const BEIJING_OFFSET_MS = 8 * 60 * 60 * 1000
    const clockText = date => `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
    const isoDate = date => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
    const isoTime = date => `${clockText(date)}:${pad2(date.getSeconds())}`

    /** Resolve one wall-clock time to its next future occurrence. */
    function nextOccurrence(hour, minute, now) {
      const target = new Date(now.getTime())
      target.setHours(hour, minute, 0, 0)
      if (target.getTime() <= now.getTime()) target.setDate(target.getDate() + 1)
      return target
    }

    /** Resolve one Beijing wall-clock time to its next future instant. */
    function nextBeijingOccurrence(hour, minute, now) {
      const shifted = new Date(now.getTime() + BEIJING_OFFSET_MS)
      const target = Date.UTC(
        shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate(),
        hour, minute, 0, 0,
      ) - BEIJING_OFFSET_MS
      return new Date(target <= now.getTime() ? target + 86400000 : target)
    }

    /** Resolve an `<input type="time">` value to its next future occurrence. */
    function fromTimeInput(value, now) {
      const parts = /^(\d{1,2}):(\d{2})/.exec(value || '')
      if (parts === null) return undefined
      return nextOccurrence(Number(parts[1]), Number(parts[2]), now)
    }

    /** Today / tomorrow / month-day for one target, in the active locale. */
    function dayWord(date, now, t) {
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
    function whenText(at, now, t) {
      return `${dayWord(at, now, t)} ${clockText(at)}`
    }

    /** The IANA zone the chosen wall-clock time is interpreted in. */
    function zoneName() {
      try {
        const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
        return typeof zone === 'string' && zone !== '' ? zone : 'UTC'
      } catch (_error) {
        return 'UTC'
      }
    }

    /** A 120-character-safe task title taken from the draft's first line. */
    function taskTitle(text) {
      const firstLine = text.split('\n').map(line => line.trim()).find(line => line !== '') || ''
      const compact = firstLine.replace(/\s+/g, ' ')
      if (compact === '') return 'Scheduled message'
      return compact.length > 60 ? `${compact.slice(0, 60)}…` : compact
    }

    /** Human text for one Remote failure or thrown error. */
    function failureText(error) {
      if (error && typeof error === 'object') {
        if (typeof error.message === 'string' && error.message !== '') return error.message
        if (typeof error.code === 'string' && error.code !== '') return error.code
      }
      return String(error)
    }

    /** Schedule input error code carried by a Remote failure, when present. */
    function failureCode(error) {
      if (error === null || typeof error !== 'object') return undefined
      const details = error.details
      if (details !== null && typeof details === 'object' && typeof details.code === 'string') return details.code
      return undefined
    }

    /* ---------------------------------------------------- delivery report */

    /**
     * The trigger creates the task and the dock slot reports that it landed.
     * The report is in-memory only: a refresh has nothing to confirm.
     */
    const reportBySession = new Map()
    const reportListeners = new Set()

    function notifyReport() {
      for (const listener of [...reportListeners]) {
        try {
          listener()
        } catch (_error) {
          /* One subscriber's failure must not skip the others. */
        }
      }
    }

    function readReport(sessionId) {
      return sessionId === undefined ? undefined : reportBySession.get(sessionId)
    }

    function writeReport(sessionId, report) {
      if (sessionId === undefined) return
      if (report === undefined) {
        if (!reportBySession.has(sessionId)) return
        reportBySession.delete(sessionId)
      } else {
        reportBySession.set(sessionId, report)
      }
      notifyReport()
    }

    /** Subscribe one component to the session's latest scheduling report. */
    function useReport(sessionId) {
      const subscribe = useCallback(listener => {
        reportListeners.add(listener)
        return () => { reportListeners.delete(listener) }
      }, [])
      const snapshot = useCallback(() => readReport(sessionId), [sessionId])
      return useSyncExternalStore(subscribe, snapshot, snapshot)
    }

    /* ---------------------------------------------------------------- icons */

    function ClockIcon({ size = 14 }) {
      return h('svg', {
        className: 'dss-glyph', width: size, height: size, viewBox: '0 0 16 16',
        fill: 'none', 'aria-hidden': true,
      },
      h('circle', { cx: 8, cy: 8, r: 5.6, stroke: 'currentColor', strokeWidth: 1.4 }),
      h('path', {
        d: 'M8 4.9v3.3l2.1 1.4', stroke: 'currentColor', strokeWidth: 1.4,
        strokeLinecap: 'round', strokeLinejoin: 'round',
      }))
    }

    function CheckIcon({ size = 14 }) {
      return h('svg', {
        className: 'dss-glyph', width: size, height: size, viewBox: '0 0 16 16',
        fill: 'none', 'aria-hidden': true,
      },
      h('path', {
        d: 'm3.6 8.4 2.9 2.8 5.9-6', stroke: 'currentColor', strokeWidth: 1.5,
        strokeLinecap: 'round', strokeLinejoin: 'round',
      }))
    }

    /* ---------------------------------------------------------- time picker */

    /** The next 12:00 or 18:00 on the Beijing clock, the off-peak starts on workdays. */
    function nextOffPeakStart(now) {
      const noon = nextBeijingOccurrence(12, 0, now)
      const evening = nextBeijingOccurrence(18, 0, now)
      return noon.getTime() <= evening.getTime() ? noon : evening
    }

    /**
     * One anchored panel of quick times plus a custom wall-clock entry.
     * @param props - the trigger element, copy, draft state, scheduling state, and callbacks.
     */
    function TimePanel({
      anchorRef, t, blank, attachments, busy, failure, onSchedule, onClose,
    }) {
      const panelRef = useRef(null)
      const firstPresetRef = useRef(null)
      const [position, setPosition] = useState(undefined)
      const [custom, setCustom] = useState(() => clockText(nextOffPeakStart(new Date())))

      const place = useCallback(() => {
        const anchor = anchorRef.current
        const panel = panelRef.current
        if (anchor === null) return
        const rect = anchor.getBoundingClientRect()
        const width = panel === null ? 272 : panel.offsetWidth
        const height = panel === null ? 260 : panel.offsetHeight
        const margin = 12
        const gap = 6
        const belowSpace = window.innerHeight - rect.bottom - gap - margin
        const aboveSpace = rect.top - gap - margin
        const fitsBelow = belowSpace >= height
        const fitsAbove = aboveSpace >= height
        // Prefer the side that holds the whole panel; never sit on the trigger.
        const openBelow = fitsBelow || (!fitsAbove && belowSpace >= aboveSpace)
        const top = openBelow ? rect.bottom + gap : Math.max(margin, rect.top - gap - height)
        const maxHeight = Math.max(120, openBelow ? belowSpace : aboveSpace)
        // A trigger near the right edge end-aligns the panel, as host pickers do.
        const startAligned = Math.max(margin, rect.left)
        const endAligned = Math.min(rect.right - width, window.innerWidth - width - margin)
        const left = startAligned + width > window.innerWidth - margin
          ? Math.max(margin, endAligned)
          : startAligned
        setPosition({ top: Math.max(margin, top), left, maxHeight })
      }, [anchorRef])

      useLayoutEffect(() => { place() }, [place])

      useEffect(() => { place() }, [custom, place])

      useEffect(() => {
        const onViewportChange = () => { place() }
        window.addEventListener('scroll', onViewportChange, true)
        window.addEventListener('resize', onViewportChange)
        return () => {
          window.removeEventListener('scroll', onViewportChange, true)
          window.removeEventListener('resize', onViewportChange)
        }
      }, [place])

      useEffect(() => {
        // Keyboard users land inside the panel; Escape hands focus back.
        if (firstPresetRef.current !== null) firstPresetRef.current.focus()
        const onPointerDown = event => {
          const target = event.target
          if (panelRef.current !== null && panelRef.current.contains(target)) return
          if (anchorRef.current !== null && anchorRef.current.contains(target)) return
          onClose()
        }
        const onKeyDown = event => {
          if (event.key !== 'Escape') return
          event.stopPropagation()
          if (onClose() === false) return
          if (anchorRef.current !== null) anchorRef.current.focus()
        }
        document.addEventListener('pointerdown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('pointerdown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown, true)
        }
      }, [anchorRef, onClose])

      const commit = useCallback(at => {
        if (busy) return
        onSchedule(at)
      }, [busy, onSchedule])

      const now = new Date()
      const customAt = fromTimeInput(custom, now)
      const quick = nextOffPeakStart(now)
      const locked = busy

      return createPortal(
        h('div', {
          ref: panelRef,
          className: 'dss-panel',
          role: 'dialog',
          'aria-label': t('picker.title'),
          'aria-busy': busy ? 'true' : undefined,
          // No data-menu-material: the host's dark-theme menu stroke would add
          // a second edge above the border drawn by .dss-panel.
          style: position === undefined
            ? { top: -10000, left: -10000 }
            : { top: position.top, left: position.left, maxHeight: position.maxHeight },
        },
        h('div', { className: 'dss-material', 'aria-hidden': 'true' }),
        h('div', { className: 'dss-backing', 'aria-hidden': 'true' }),
        h('div', { className: 'dss-panel-body' },
          h('div', null,
            h('div', { className: 'dss-panel-title' }, t('picker.title')),
            h('div', { className: 'dss-panel-sub' }, t(blank ? 'picker.subtitleNew' : 'picker.subtitle')),
          ),
          h('div', { className: 'dss-presets' },
            h('button', {
              ref: firstPresetRef,
              type: 'button',
              className: 'dss-preset',
              disabled: locked,
              'aria-label': t('picker.quickLabel', { when: whenText(quick, now, t) }),
              title: t('picker.quickHint'),
              onClick: () => { commit(quick.getTime()) },
            },
            h('span', { className: 'dss-preset-time' }, clockText(quick)),
            h('span', { className: 'dss-preset-day' }, dayWord(quick, now, t)),
            h('span', { className: 'dss-preset-tag' }, t('picker.quick')))),
          h('div', { className: 'dss-sep' }, t('picker.other')),
          h('div', { className: 'dss-custom' },
            h('input', {
              className: 'dss-time',
              type: 'time',
              step: 60,
              value: custom,
              disabled: busy,
              'aria-label': t('picker.other'),
              onChange: event => { setCustom(event.target.value) },
              onKeyDown: event => {
                if (event.key !== 'Enter' || customAt === undefined || locked) return
                event.preventDefault()
                commit(customAt.getTime())
              },
            }),
            h('button', {
              type: 'button',
              className: 'dss-use',
              disabled: customAt === undefined || locked,
              onClick: () => { if (customAt !== undefined) commit(customAt.getTime()) },
            }, t('picker.use'))),
          customAt === undefined
            ? null
            : h('div', { className: 'dss-resolved' },
              t('picker.resolved', { when: whenText(customAt, now, t) })),
          attachments > 0
            ? h('div', { className: 'dss-panel-warn' }, t('picker.attachments'))
            : null,
          failure === undefined
            ? null
            : h('div', {
              className: 'dss-panel-error',
              role: 'alert',
              title: failure.detail,
            }, failure.text),
          h('div', {
            className: 'dss-hint',
            role: busy ? 'status' : undefined,
          }, busy ? t('picker.busy') : t('picker.hint')))),
        document.body,
      )
    }

    /* ------------------------------------------------------------- trigger */

    /**
     * The clock control: opens the time panel and creates the task when a time is chosen.
     * @param props - standard Session props plus the Client context.
     */
    function ClockTrigger({
      ctx, t, sessionId, useSession, useInput, useSessions, useWorkspaces, useProjection, inputActions,
    }) {
      const draft = useInput(state => state.draft)
      const attachments = useInput(state => state.attachmentIds.length)
      const blank = useSession(state => state.blank)
      // A blank Session has nothing to continue, and more than one scheduled message
      // would otherwise all land in it. Create one Session per task instead.
      const sessionCwd = useSessions(state => state.byId?.[sessionId]?.cwd)
      const workspaceCwd = useWorkspaces(state =>
        (state.items ?? []).find(item => item.sessionIds.includes(sessionId))?.path)
      const cwd = sessionCwd ?? workspaceCwd
      const agentPreset = useProjection('agentPreset')
      const [open, setOpen] = useState(false)
      const [busy, setBusy] = useState(false)
      const [failure, setFailure] = useState(undefined)
      const anchorRef = useRef(null)
      const submitLock = useRef(false)

      useEffect(() => {
        setOpen(false)
        setFailure(undefined)
      }, [sessionId])

      const empty = draft.trim() === ''

      useEffect(() => {
        // The picker only exists for a draft it can schedule. If the draft
        // empties while it is open, close it instead of leaving dead controls.
        if (open && empty) setOpen(false)
      }, [empty, open])

      const close = useCallback(() => {
        if (submitLock.current) return false
        setOpen(false)
        return true
      }, [])

      const promptForDraft = useCallback(() => {
        const scope = ctx.sessions.scope(sessionId)
        if (scope === undefined) return
        const input = ctx.conversation.input.for(scope)
        // The host keeps info notices inline until something replaces them, but
        // shows error notices as a transient toast. This prompt is one-shot.
        input.notify('error', t('trigger.needDraft'))
        input.focus()
      }, [ctx, sessionId, t])

      const schedule = useCallback(async at => {
        const text = draft.trim()
        if (text === '' || submitLock.current) return
        if (at <= Date.now()) {
          setFailure({ text: t('picker.expired') })
          return
        }
        submitLock.current = true
        setBusy(true)
        setFailure(undefined)
        try {
          const date = new Date(at)
          const result = await ctx.remote.schedule.create({
            title: taskTitle(text),
            prompt: text,
            timing: { kind: 'at', at: { date: isoDate(date), time: isoTime(date), time_zone: zoneName() } },
            target: blank
              ? {
                kind: 'new_once',
                create: {
                  ...(cwd === undefined ? {} : { cwd }),
                  ...(agentPreset === undefined ? {} : { agentPreset }),
                },
              }
              : { kind: 'session', sessionId },
          })
          if (result !== undefined && result.ok === false) {
            const code = failureCode(result.error)
            setFailure({
              text: code === 'not_future' ? t('picker.expired') : t('picker.failed'),
              detail: failureText(result.error),
            })
            return
          }
          inputActions.setDraft('')
          setOpen(false)
          writeReport(sessionId, { at, attachments: attachments > 0, createdAt: Date.now() })
          if (anchorRef.current !== null) anchorRef.current.focus()
        } catch (error) {
          setFailure({ text: t('picker.failed'), detail: failureText(error) })
        } finally {
          submitLock.current = false
          setBusy(false)
        }
      }, [agentPreset, attachments, blank, ctx, cwd, draft, inputActions, sessionId, t])

      return h('div', { className: 'dss-root' },
        h('button', {
          ref: anchorRef,
          type: 'button',
          className: 'dss-trigger',
          'aria-haspopup': 'dialog',
          'aria-expanded': open,
          'aria-label': t('trigger'),
          title: t('trigger.tooltip'),
          onClick: () => {
            if (submitLock.current) return
            if (open) {
              setOpen(false)
              return
            }
            setFailure(undefined)
            if (empty) {
              promptForDraft()
              return
            }
            setOpen(true)
          },
        },
        h(ClockIcon, { size: 14 }),
        h('span', { className: 'dss-trigger-label' }, t('trigger'))),
        open
          ? h(TimePanel, {
            anchorRef,
            t,
            blank,
            attachments,
            busy,
            failure,
            onSchedule: schedule,
            onClose: close,
          })
          : null)
    }

    /* --------------------------------------------------------- report bar */

    /**
     * The result bar above the composer card: confirms one created task and
     * dismisses itself after a few seconds.
     * @param props - standard Session props and copy.
     */
    function ReportBar({ t, sessionId }) {
      const report = useReport(sessionId)
      const expired = report !== undefined && report.createdAt + 10000 <= Date.now()

      useEffect(() => {
        if (report === undefined) return undefined
        if (expired) {
          writeReport(sessionId, undefined)
          return undefined
        }
        const remaining = report.createdAt + 10000 - Date.now()
        const timer = setTimeout(() => { writeReport(sessionId, undefined) }, remaining)
        return () => { clearTimeout(timer) }
      }, [expired, report, sessionId])

      if (report === undefined || expired) return null

      const at = new Date(report.at)
      return h('div', { className: 'dss-dock' },
        h('div', { className: 'dss-bar', role: 'status' },
          h('span', { className: 'dss-bar-icon', 'data-state': 'done' }, h(CheckIcon, { size: 14 })),
          h('span', { className: 'dss-bar-label' },
            t('bar.done', { day: dayWord(at, new Date(), t), time: clockText(at) })),
          h('span', { className: 'dss-bar-note' },
            report.attachments ? t('bar.doneAttachments') : t('bar.doneHint')),
          h('div', { className: 'dss-bar-actions' },
            h('button', {
              type: 'button',
              className: 'dss-ghost',
              onClick: () => { writeReport(sessionId, undefined) },
            }, t('bar.dismiss')))))
    }

    /* --------------------------------------------------------------- plugin */

    function mountStyles() {
      if (typeof document === 'undefined') return () => {}
      const tag = document.createElement('style')
      tag.dataset.plugin = NAME
      tag.dataset.pluginCss = STYLE_TAG_ID
      tag.textContent = STYLES
      document.head.appendChild(tag)
      return () => { tag.remove() }
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.schedule', 'sessions', 'conversation'],
      apply(ctx) {
        ctx.effect(() => mountStyles(), `${NAME}: styles`)
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), `${NAME}: dictionaries`)

        ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
          name: 'conversation.input.left',
          id: 'schedule-send',
          order: 100,
          locale: NS,
        }, props => h(ClockTrigger, { ...props, ctx })))

        ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
          name: 'conversation.input.dock',
          id: 'schedule-send',
          order: 30,
          locale: NS,
        }, ReportBar))
      },
    }
  },
})
