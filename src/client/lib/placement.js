import {
  TIME_PANEL_GAP,
  TIME_PANEL_MARGIN,
  TIME_PANEL_MIN_HEIGHT,
} from '../constants.js'

/**
 * Position the fixed time picker against its composer trigger.
 * Prefers the side that holds the whole panel, keeps it inside the 12px
 * viewport margin, and end-aligns it near the right edge like host pickers.
 *
 * @param {{ left: number, right: number, top: number, bottom: number }} trigger
 * @param {{ width: number, height: number }} panel
 * @param {{ width: number, height: number }} viewport
 */
export function placeTimePanel(trigger, panel, viewport) {
  const width = panel.width
  const height = panel.height
  const belowSpace = viewport.height - trigger.bottom - TIME_PANEL_GAP - TIME_PANEL_MARGIN
  const aboveSpace = trigger.top - TIME_PANEL_GAP - TIME_PANEL_MARGIN
  const fitsBelow = belowSpace >= height
  const fitsAbove = aboveSpace >= height
  // Prefer the side that holds the whole panel; never sit on the trigger.
  const openBelow = fitsBelow || (!fitsAbove && belowSpace >= aboveSpace)
  const top = openBelow ? trigger.bottom + TIME_PANEL_GAP : Math.max(TIME_PANEL_MARGIN, trigger.top - TIME_PANEL_GAP - height)
  const maxHeight = Math.max(TIME_PANEL_MIN_HEIGHT, openBelow ? belowSpace : aboveSpace)
  // A trigger near the right edge end-aligns the panel, as host pickers do.
  const startAligned = Math.max(TIME_PANEL_MARGIN, trigger.left)
  const endAligned = Math.min(trigger.right - width, viewport.width - width - TIME_PANEL_MARGIN)
  const left = startAligned + width > viewport.width - TIME_PANEL_MARGIN
    ? Math.max(TIME_PANEL_MARGIN, endAligned)
    : startAligned
  return { top: Math.max(TIME_PANEL_MARGIN, top), left, maxHeight }
}
