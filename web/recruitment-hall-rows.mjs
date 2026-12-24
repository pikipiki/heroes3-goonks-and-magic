const smallestSingleRow = 132
const rowStep = (list) =>
  (list.firstElementChild?.getBoundingClientRect().height || 0) +
  (parseFloat(getComputedStyle(list).rowGap) || 0)
export const readScroll = (list) => ({
  top: list.scrollTop,
  step: rowStep(list),
})
export function restoreScroll(list, scroll) {
  const step = rowStep(list)
  list.scrollTop =
    scroll.step && step ? (scroll.top * step) / scroll.step : scroll.top
}
export function resizeHallRows(panel) {
  const list = panel.querySelector('.hall-families')
  if (!list) return
  const style = getComputedStyle(list)
  const gap = parseFloat(style.rowGap) || 0
  const space =
    list.clientHeight -
    parseFloat(style.paddingTop) -
    parseFloat(style.paddingBottom)
  const viewport = panel.closest('#mobile-app')?.getBoundingClientRect()
  if (space <= gap) return
  const portrait = !!viewport && viewport.height > viewport.width
  const rows = portrait ? 2 : 1
  list.dataset['visibleRows'] = String(rows)
  const smallest = portrait ? 0 : smallestSingleRow
  const available = Math.floor((space - gap * (rows - 1)) / rows)
  const height = `${Math.max(smallest, available)}px`
  if (list.style.getPropertyValue('--hall-row-height') === height) return
  const scroll = readScroll(list)
  list.style.setProperty('--hall-row-height', height)
  const step = rowStep(list)
  if (scroll.step && step) list.scrollTop = (scroll.top * step) / scroll.step
}
