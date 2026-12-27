const VERTICAL_GAP = 12
const MINIMUM_AVAILABLE_HEIGHT = 1
const DEFAULT_TOP_INSET = 8
const MAXIMUM_MENU_HEIGHT = 160
const OPTION_HEIGHT = 48
const MENU_VERTICAL_PADDING = 16
const DOWN_DIRECTION = 'down'
const UP_DIRECTION = 'up'
const DEFAULT_DIRECTION = 'auto'
export function selectMenuGeometry({
  measuredTop,
  measuredBottom,
  viewportHeight,
  optionCount,
  direction = DEFAULT_DIRECTION,
}) {
  const topInset = measuredTop ?? DEFAULT_TOP_INSET
  const bottomInset = measuredBottom ?? viewportHeight
  const availableAbove = Math.max(
    MINIMUM_AVAILABLE_HEIGHT,
    topInset - VERTICAL_GAP,
  )
  const availableBelow = Math.max(
    MINIMUM_AVAILABLE_HEIGHT,
    viewportHeight - bottomInset - VERTICAL_GAP,
  )
  const desiredHeight = Math.min(
    MAXIMUM_MENU_HEIGHT,
    optionCount * OPTION_HEIGHT + MENU_VERTICAL_PADDING,
  )
  const fitsBelow = availableBelow >= desiredHeight
  const belowPreferred = availableBelow >= availableAbove
  const autoOpensDown = fitsBelow || belowPreferred
  const opensDown =
    direction === DOWN_DIRECTION ||
    (direction !== UP_DIRECTION && autoOpensDown)
  const availableHeight = opensDown ? availableBelow : availableAbove
  return { opensDown, availableHeight }
}
