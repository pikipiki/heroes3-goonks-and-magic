import { getLanguage } from './locale-state.mjs'
import { canCloseTavern } from './native-dialog.mjs'
import { required } from './required-value.mjs'
import { pressTavern } from './tavern-actions.mjs'
import { tavernMarkup } from './tavern-markup.mjs'
import { findPortraits, paintPortrait } from './tavern-portraits.mjs'
import { renderMarkup, useScreenComponents } from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
const signatureOf = ({ turn, tavern, tavernHeroes }) =>
  JSON.stringify([getLanguage(), turn, tavern, tavernHeroes])
export function createMobileTavern({ root, command, pointer }) {
  const play = root.querySelector('.mobile-play')
  let state = {}
  let panel
  let signature
  let portraits = []
  const handleAction = (event) =>
    pressTavern(event, state, { command, pointer })
  function mountPanel() {
    panel = document.createElement('section')
    panel.className = 'mobile-tavern'
    panel.setAttribute('aria-labelledby', 'mobile-tavern-title')
    panel.addEventListener('click', handleAction)
    required(play, 'tavern screen').append(panel)
    return panel
  }
  function unmountPanel(mounted) {
    mounted.removeEventListener('click', handleAction)
    required(useModalBoundary(mounted), 'tavern dialog').setOpen(false)
    mounted.remove()
    panel = undefined
    signature = undefined
    portraits = []
  }
  function render(mounted) {
    const rumor = mounted.querySelector('[data-ui-accordion]')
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
