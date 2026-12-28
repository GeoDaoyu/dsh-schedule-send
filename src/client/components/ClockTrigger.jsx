import { useCallback, useEffect, useRef, useState } from 'react'
import { failureCode, failureText } from '../lib/errors.js'
import { writeReport } from '../report.js'
import { isoDate, isoTime, taskTitle, zoneName } from '../time.js'
import { ClockIcon } from './icons.jsx'
import { TimePanel } from './TimePanel.jsx'

/**
 * The clock control: opens the time panel and creates the task when a time is chosen.
 * @param props - standard Session props plus the Client context.
 */
export function ClockTrigger({
  ctx, t, sessionId, useSession, useInput, useSessions, useWorkspaces, useProjection, inputActions,
}) {
  const draft = useInput(state => state.draft)
  const attachments = useInput(state => state.attachmentIds.length)
  const blank = useSession(state => state.blank)
  // A blank Session has nothing to continue, and more than one scheduled message
  // would otherwise all land in it. Create one Session per task instead.
  const sessionCwd = useSessions(state => state.byId?.[sessionId]?.cwd)
  const workspace = useWorkspaces(state =>
    (state.items ?? []).find(item => item.sessionIds.includes(sessionId)))
  const workspaceId = workspace?.workspaceId
  const cwd = sessionCwd ?? workspace?.path
  const agentPreset = useProjection('agentPreset')
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState(undefined)
  const anchorRef = useRef(null)
  const submitLock = useRef(false)
  const requestRef = useRef(0)

  useEffect(() => {
    requestRef.current += 1
    submitLock.current = false
    setBusy(false)
    setOpen(false)
    setFailure(undefined)
  }, [sessionId])

  const empty = draft.trim() === ''

  useEffect(() => {
    // A picker with no draft has nothing to schedule. Close it so a later
    // edit cannot leave a stale time selection sitting open.
    if (open && empty) setOpen(false)
  }, [empty, open])

  const close = useCallback(() => {
    if (submitLock.current) return false
    setOpen(false)
    return true
  }, [])

  const schedule = useCallback(async at => {
    const text = draft.trim()
    if (text === '' || submitLock.current) return
    if (at <= Date.now()) {
      setFailure({ text: t('picker.expired') })
      return
    }
    submitLock.current = true
    const requestId = ++requestRef.current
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
              ...(workspaceId === undefined
                ? (cwd === undefined ? {} : { cwd })
                : { workspaceId }),
              ...(agentPreset === undefined ? {} : { agentPreset }),
            },
          }
          : { kind: 'session', sessionId },
      })
      if (result !== undefined && result.ok === false) {
        if (requestRef.current !== requestId) return
        const code = failureCode(result.error)
        setFailure({
          text: code === 'not_future' ? t('picker.expired') : t('picker.failed'),
          detail: failureText(result.error),
        })
        return
      }
      inputActions.setDraft('')
      writeReport(sessionId, { at, attachments: attachments > 0, createdAt: Date.now() })
      if (requestRef.current !== requestId) return
      setOpen(false)
      if (anchorRef.current !== null) anchorRef.current.focus()
    } catch (error) {
      if (requestRef.current !== requestId) return
      setFailure({ text: t('picker.failed'), detail: failureText(error) })
    } finally {
      if (requestRef.current !== requestId) return
      submitLock.current = false
      setBusy(false)
    }
  }, [agentPreset, attachments, blank, ctx, cwd, draft, inputActions, sessionId, t, workspaceId])

  return (
    <div className="dss-root">
      <button
        ref={anchorRef}
        type="button"
        className="dss-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-busy={busy || undefined}
        aria-label={t('trigger')}
        title={t('trigger.tooltip')}
        onClick={() => {
          if (submitLock.current) return
          if (open) {
            setOpen(false)
            return
          }
          if (empty) return
          setFailure(undefined)
          setOpen(true)
        }}
      >
        <ClockIcon size={16} />
        <span className="dss-trigger-label">{t('trigger')}</span>
      </button>
      {open
        ? (
          <TimePanel
            anchorRef={anchorRef}
            t={t}
            blank={blank}
            attachments={attachments}
            busy={busy}
            failure={failure}
            onSchedule={schedule}
            onClose={close}
          />
        )
        : null}
    </div>
  )
}
