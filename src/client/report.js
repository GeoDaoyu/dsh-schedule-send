import { useCallback, useSyncExternalStore } from 'react'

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

export function readReport(sessionId) {
  return sessionId === undefined ? undefined : reportBySession.get(sessionId)
}

export function writeReport(sessionId, report) {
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
export function useReport(sessionId) {
  const subscribe = useCallback(listener => {
    reportListeners.add(listener)
    return () => { reportListeners.delete(listener) }
  }, [])
  const snapshot = useCallback(() => readReport(sessionId), [sessionId])
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}
