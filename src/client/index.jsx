/**
 * Browser entry for dsh-schedule-send.
 *
 * Registers the clock trigger in conversation.input.left and the result bar in
 * conversation.input.dock. Choosing a time creates a one-shot task through
 * the official schedule Remote without a model turn.
 */
import { ClockTrigger } from './components/ClockTrigger.jsx'
import { ReportBar } from './components/ReportBar.jsx'
import { messages } from './messages.js'
import reportStyles from './styles/report-bar.css'
import panelStyles from './styles/time-panel.css'
import triggerStyles from './styles/trigger.css'

const NAME = 'dsh-schedule-send'
const NS = 'scheduleSend'
const STYLES = `${triggerStyles}\n${panelStyles}\n${reportStyles}`

/** Mount the plugin stylesheet once for the lifetime of the slot owner. */
function mountStyles() {
  if (typeof document === 'undefined') return () => {}
  const tag = document.createElement('style')
  tag.dataset.plugin = NAME
  tag.dataset.pluginCss = `${NAME}/styles.css`
  tag.textContent = STYLES
  document.head.appendChild(tag)
  return () => { tag.remove() }
}

export const inject = ['slots', 'locale', 'remote', 'remote.schedule']

export function apply(ctx) {
  ctx.effect(() => mountStyles(), `${NAME}: styles`)
  ctx.effect(() => ctx.locale.register(NS, messages), `${NAME}: dictionaries`)

  ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
    name: 'conversation.input.left',
    id: 'schedule-send',
    order: 100,
    locale: NS,
  }, props => <ClockTrigger {...props} ctx={ctx} />))

  ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
    name: 'conversation.input.dock',
    id: 'schedule-send',
    order: 30,
    locale: NS,
  }, ReportBar))
}
