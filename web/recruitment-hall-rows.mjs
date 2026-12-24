const rowStep = (list) =>
  (list.firstElementChild?.getBoundingClientRect().height || 0) +
  (parseFloat(getComputedStyle(list).rowGap) || 0)
export const readScroll = (list) => ({
  top: list.scrollTop,
  step: rowStep(list),
})
export function restoreScroll(list, { top, step }) {
  const current = rowStep(list)
  list.scrollTop = step && current ? (top * current) / step : top
}
function visibleRows(panel) {
  const viewport = panel.closest('#mobile-app')?.getBoundingClientRect()
  return viewport && viewport.height > viewport.width ? 2 : 1
}
export function resizeHallRows(panel) {
  const list = panel.querySelector('.hall-families')
  if (!list) return
  const { rowGap, paddingTop, paddingBottom } = getComputedStyle(list)
  const gap = parseFloat(rowGap) || 0
  const space =
    list.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom)
  if (space <= gap) return
  const rows = visibleRows(panel)
  list.dataset['visibleRows'] = String(rows)
  const height = `${Math.max(rows === 2 ? 0 : 132, Math.floor((space - gap * (rows - 1)) / rows))}px`
  if (list.style.getPropertyValue('--hall-row-height') === height) return
  const { top, step } = readScroll(list)
  list.style.setProperty('--hall-row-height', height)
  const current = rowStep(list)
  if (step && current) list.scrollTop = (top * current) / step
}
