import {
  readScroll,
  resizeHallRows,
  restoreScroll,
} from './recruitment-hall-rows.mjs'
import type { HallScroll } from './recruitment-hall-rows.mjs'

export interface HallList {
  readonly attach: (list: HTMLElement) => () => void
  readonly resize: () => void
  readonly remember: () => void
  readonly restore: () => void
  readonly forget: () => void
}

const HALL_MODE = 'fort'
const PASSIVE = { passive: true }

function isHallShown(list: Element): boolean {
  return list.closest<HTMLElement>('#mobile-app')?.dataset['mode'] === HALL_MODE
}

export function createHallList(onResize: () => void): HallList {
  let shown: HTMLElement | null = null
  let saved: HallScroll | null = null

  function remember(): void {
    if (shown) {
      saved = readScroll(shown)
    }
  }

  function restore(): void {
    if (shown && saved) {
      restoreScroll(shown, saved)
    }
  }

  function forget(): void {
    saved = null
  }

  function resize(): void {
    if (shown) {
      resizeHallRows(shown)
    }
  }

  function settle(): void {
    resize()
    onResize()
  }

  function attach(list: HTMLElement): () => void {
    const sizes = new ResizeObserver(settle)

    function follow(): void {
      if (isHallShown(list)) {
        remember()
      }
    }

    function detach(): void {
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
