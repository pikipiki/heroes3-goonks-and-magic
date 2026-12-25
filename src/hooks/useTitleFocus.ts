import { useCallback, useRef } from 'react'
import type { TitleFocus } from './useTitleFocus.types'

const OUT_OF_TAB_ORDER = -1

function focusTitle(title: HTMLElement): void {
  function leaveTabOrder(): void {
    title.removeAttribute('tabindex')
  }

  title.tabIndex = OUT_OF_TAB_ORDER
  title.focus({ preventScroll: true })
  title.addEventListener('blur', leaveTabOrder, { once: true })
}

export function useTitleFocus(): TitleFocus {
  const titleRef = useRef<HTMLHeadingElement>(null)

  const guardFocus = useCallback((guarded: HTMLElement | null) => {
    function moveFocus(): void {
      if (titleRef.current && guarded?.contains(document.activeElement)) {
        focusTitle(titleRef.current)
      }
    }

    return moveFocus
  }, [])

  return { titleRef, guardFocus }
}
