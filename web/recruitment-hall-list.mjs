import {
  readScroll,
  resizeHallRows,
  restoreScroll,
} from './recruitment-hall-rows.mjs'
const HALL_MODE = 'fort'
const PASSIVE = { passive: true }
function isHallShown(list) {
  return list.closest('#mobile-app')?.dataset['mode'] === HALL_MODE
}
export function createHallList(onResize) {
  let shown = null
  let saved = null
  function remember() {
    if (shown) {
      saved = readScroll(shown)
    }
  }
  function restore() {
    if (shown && saved) {
      restoreScroll(shown, saved)
    }
  }
  function forget() {
    saved = null
  }
  function resize() {
    if (shown) {
      resizeHallRows(shown)
    }
  }
  function settle() {
    resize()
    onResize()
  }
  function attach(list) {
    const sizes = new ResizeObserver(settle)
    function follow() {
      if (isHallShown(list)) {
        remember()
      }
    }
    function detach() {
      sizes.disconnect()
      list.removeEventListener('scroll', follow)
      shown = null
    }
    shown = list
    list.addEventListener('scroll', follow, PASSIVE)
    sizes.observe(list)
    return detach
  }
  return { attach, resize, remember, restore, forget }
}
