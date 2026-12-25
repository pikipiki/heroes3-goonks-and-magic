import { getLanguage } from './locale-state.mjs'
import { canCloseTavern } from './native-dialog.mjs'
import { required } from './required-value.mjs'
import { pressTavern } from './tavern-actions.mjs'
import type { TavernOrders } from './tavern-actions.mjs'
import { tavernMarkup } from './tavern-markup.mjs'
import type { TavernState } from './tavern-markup.mjs'
import { findPortraits, paintPortrait } from './tavern-portraits.mjs'
import type { TavernPortrait } from './tavern-portraits.mjs'
import { renderMarkup, useScreenComponents } from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'

export interface TavernOptions extends TavernOrders {
  readonly root: Element
}

export interface MobileTavern {
  readonly update: (next: TavernState) => void
  readonly paint: (source: HTMLCanvasElement) => boolean
}

const signatureOf = ({ turn, tavern, tavernHeroes }: TavernState) =>
  JSON.stringify([getLanguage(), turn, tavern, tavernHeroes])

export function createMobileTavern({
  root,
  command,
  pointer,
}: TavernOptions): MobileTavern {
  const play = root.querySelector('.mobile-play')
  let state: TavernState = {}
  let panel: HTMLElement | undefined
  let signature: string | undefined
  let portraits: readonly TavernPortrait[] = []

  const handleAction = (event: Event) =>
    pressTavern(event, state, { command, pointer })

  function mountPanel(): HTMLElement {
    panel = document.createElement('section')
    panel.className = 'mobile-tavern'
    panel.setAttribute('aria-labelledby', 'mobile-tavern-title')
    panel.addEventListener('click', handleAction)
    required(play, 'tavern screen').append(panel)

    return panel
  }

  function unmountPanel(mounted: HTMLElement) {
    mounted.removeEventListener('click', handleAction)
    required(useModalBoundary(mounted), 'tavern dialog').setOpen(false)
    mounted.remove()
    panel = undefined
    signature = undefined
    portraits = []
  }

  function render(mounted: HTMLElement) {
    const rumor = mounted.querySelector<HTMLDetailsElement>(
      '[data-ui-accordion]',
    )
    renderMarkup(mounted, tavernMarkup(state, !!rumor?.open))
    portraits = findPortraits(mounted, Object.values(state.tavernHeroes || {}))
    useScreenComponents(mounted)
  }

  return {
    update(next) {
      state = next
      const active = canCloseTavern(next)
      root.toggleAttribute('data-mobile-tavern', active)
      if (!active) {
        if (panel) unmountPanel(panel)

        return
      }

      const mounted = panel ?? mountPanel()
      const key = signatureOf(next)
      if (key === signature) return

      signature = key
      render(mounted)
    },
    paint(source) {
      if (!panel) return false

      for (const portrait of portraits) paintPortrait(portrait, source)

      return true
    },
  }
}
