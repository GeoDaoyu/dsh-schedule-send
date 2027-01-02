import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { TIME_PANEL_FALLBACK_HEIGHT, TIME_PANEL_FALLBACK_WIDTH } from '../constants.js'
import { placeTimePanel } from '../lib/placement.js'
import { clockText, dayWord, fromTimeInput, nextOffPeakStart, whenText } from '../time.js'

/**
 * One anchored panel of quick times plus a custom wall-clock entry.
 * @param props - the trigger ref, copy, draft state, scheduling state, and callbacks.
 */
export function TimePanel({
  anchorRef, t, blank, empty, attachments, busy, failure, onSchedule, onClose,
}) {
  const panelRef = useRef(null)
  const firstPresetRef = useRef(null)
  const [position, setPosition] = useState(undefined)
  const [custom, setCustom] = useState(() => clockText(nextOffPeakStart(new Date())))

  const place = useCallback(() => {
    const anchor = anchorRef.current
    const panel = panelRef.current
    if (anchor === null) return
    setPosition(placeTimePanel(
      anchor.getBoundingClientRect(),
      {
        width: panel === null ? TIME_PANEL_FALLBACK_WIDTH : panel.offsetWidth,
        height: panel === null ? TIME_PANEL_FALLBACK_HEIGHT : panel.offsetHeight,
      },
      { width: window.innerWidth, height: window.innerHeight },
    ))
  }, [anchorRef])

  useLayoutEffect(() => { place() }, [place])

  useEffect(() => { place() }, [custom, place])

  useEffect(() => {
    // Status and error rows can change the panel height while it stays open.
    // Keep the anchored position correct as those rows appear or disappear.
    const panel = panelRef.current
    if (panel === null || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => { place() })
    observer.observe(panel)
    return () => { observer.disconnect() }
  }, [place])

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
    <div
      ref={panelRef}
      className="dss-panel"
      role="dialog"
      aria-label={t('picker.title')}
      aria-busy={busy ? 'true' : undefined}
      // No data-menu-material: the host's dark-theme menu stroke would add
      // a second edge above the border drawn by .dss-panel.
      style={position === undefined
        ? { top: -10000, left: -10000 }
        : { top: position.top, left: position.left, maxHeight: position.maxHeight }}
    >
      <div className="dss-material" aria-hidden="true" />
      <div className="dss-backing" aria-hidden="true" />
      <div className="dss-panel-body">
        <div>
          <div className="dss-panel-title">{t('picker.title')}</div>
          <div className="dss-panel-sub">{t(blank ? 'picker.subtitleNew' : 'picker.subtitle')}</div>
        </div>
        {empty
          ? <div className="dss-panel-warn" role="status">{t('picker.noContent')}</div>
          : null}
        <div className="dss-presets">
          <button
            ref={firstPresetRef}
            type="button"
            className="dss-preset"
            disabled={locked}
            aria-label={t('picker.quickLabel', { when: whenText(quick, now, t) })}
            title={t('picker.quickHint')}
            onClick={() => { commit(quick.getTime()) }}
          >
            <span className="dss-preset-time">{clockText(quick)}</span>
            <span className="dss-preset-day">{dayWord(quick, now, t)}</span>
            <span className="dss-preset-tag">{t('picker.quick')}</span>
          </button>
        </div>
        <div className="dss-sep">{t('picker.other')}</div>
        <div className="dss-custom">
          <input
            className="dss-time"
            type="time"
            step={60}
            value={custom}
            disabled={busy}
            aria-label={t('picker.other')}
            onChange={event => { setCustom(event.target.value) }}
            onKeyDown={event => {
              if (event.key !== 'Enter' || customAt === undefined || locked) return
              event.preventDefault()
              commit(customAt.getTime())
            }}
          />
          <button
            type="button"
            className="dss-use"
            disabled={customAt === undefined || locked}
            onClick={() => { if (customAt !== undefined) commit(customAt.getTime()) }}
          >
            {t('picker.use')}
          </button>
        </div>
        {customAt === undefined
          ? null
          : (
            <div className="dss-resolved">
              {t('picker.resolved', { when: whenText(customAt, now, t) })}
            </div>
          )}
        {attachments > 0
          ? <div className="dss-panel-warn">{t('picker.attachments')}</div>
          : null}
        {failure === undefined
          ? null
          : (
            <div className="dss-panel-error" role="alert" title={failure.detail}>
              {failure.text}
            </div>
          )}
        {/* The empty-draft warning replaces the normal action hint; keeping both
            would promise a task that choosing a time cannot create yet. */}
        {empty && !busy
          ? null
          : (
            <div className="dss-hint" role={busy ? 'status' : undefined}>
              {busy ? t('picker.busy') : t('picker.hint')}
            </div>
          )}
      </div>
    </div>,
    document.body,
  )
}
