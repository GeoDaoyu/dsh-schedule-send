import { useEffect } from 'react'
import { REPORT_TTL_MS } from '../constants.js'
import { useReport, writeReport } from '../report.js'
import { clockText, dayWord } from '../time.js'
import { CheckIcon } from './icons.jsx'

/**
 * The result bar above the composer card: confirms one created task and
 * dismisses itself after a few seconds.
 * @param props - standard Session props and copy.
 */
export function ReportBar({ t, sessionId }) {
  const report = useReport(sessionId)
  const expired = report !== undefined && report.createdAt + REPORT_TTL_MS <= Date.now()

  useEffect(() => {
    if (report === undefined) return undefined
    if (expired) {
      writeReport(sessionId, undefined)
      return undefined
    }
    const remaining = report.createdAt + REPORT_TTL_MS - Date.now()
    const timer = setTimeout(() => { writeReport(sessionId, undefined) }, remaining)
    return () => { clearTimeout(timer) }
  }, [expired, report, sessionId])

  if (report === undefined || expired) return null

  const at = new Date(report.at)
  return (
    <div className="dss-dock">
      <div className="dss-bar" role="status">
        <span className="dss-bar-icon" data-state="done">
          <CheckIcon size={14} />
        </span>
        <span className="dss-bar-label">
          {t('bar.done', { day: dayWord(at, new Date(), t), time: clockText(at) })}
        </span>
        <span className="dss-bar-note">
          {report.attachments ? t('bar.doneAttachments') : t('bar.doneHint')}
        </span>
        <div className="dss-bar-actions">
          <button
            type="button"
            className="dss-ghost"
            onClick={() => { writeReport(sessionId, undefined) }}
          >
            {t('bar.dismiss')}
          </button>
        </div>
      </div>
    </div>
  )
}
