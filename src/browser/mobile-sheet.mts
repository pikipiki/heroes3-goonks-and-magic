import { normalizeReturnControls } from './back-buttons.mjs'
import { bindPress } from './mobile-press.mjs'
import { required } from './required-value.mjs'
import { clearRenderedNodes } from './ui/render.mjs'

import type { MobileSheet, MobileSheetOptions } from './mobile-sheet.types.mjs'

export function connectMobileSheet(options: MobileSheetOptions): MobileSheet {
  const { root, sheet, body, mount } = options
  const closeButton = required(
    sheet.querySelector<HTMLButtonElement>('[data-ui="close-sheet"]'),
    'mobile sheet close control',
  )
  let kind = ''
  let previousFocus: Element | null = null

  function close(): void {
    const weekly = kind === 'weekly-recruits'
    const route = kind === 'build' ? options.cancelConstruction() : null
    options.forgetArmy()
    mount.hide()
    kind = ''
    delete root.dataset.sheet
    options.resetGestures()
    normalizeReturnControls(document.body)
    clearRenderedNodes(body)
    if (weekly) {
      options.closeWeeklyRecruits()
    }

    function restore(): void {
      if (kind) {
        return
      }

      const opener = previousFocus
      const focusable =
        opener instanceof HTMLElement || opener instanceof SVGElement
      if (route && options.getMode() === 'fort') {
        options.focusHallUnit(route.unitId)
      } else if (focusable && opener.isConnected) {
        opener.focus({ preventScroll: true })
      }
    }

    const fromFort = route && options.getMode() === 'fort'
    if (weekly || fromFort) {
      requestAnimationFrame(restore)
    } else {
      restore()
    }
  }

  function open(nextKind: string, title: string): void {
    previousFocus = document.activeElement
    options.resetGestures()
    kind = nextKind
    root.dataset.sheet = nextKind
    mount.show()
    const heading = required(
      root.querySelector('#sheet-title'),
      'mobile sheet title',
    )
    heading.textContent = title
    clearRenderedNodes(body)
    normalizeReturnControls(document.body)
    const currentClose = required(
      sheet.querySelector<HTMLButtonElement>('[data-ui=close-sheet]'),
      'mobile sheet close control',
    )
    currentClose.focus({ preventScroll: true })
  }

  function currentKind(): string {
    return kind
  }

  bindPress(closeButton, close)

  return { currentKind, open, close }
}
