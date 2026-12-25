import { useModalBoundary } from './ui/modal-boundary.mjs'

const INSTANT = 0

export function createPanelSwap(
  panels: readonly HTMLElement[],
): (shown: boolean) => void {
  let wasShown = false
  let isInstant = false

  return (shown) => {
    const swaps = shown && wasShown

    wasShown = shown
    if (swaps === isInstant) {
      return
    }

    isInstant = swaps
    for (const panel of panels) {
      useModalBoundary(panel)?.update({
        transitionDuration: swaps ? INSTANT : undefined,
      })
    }
  }
}
