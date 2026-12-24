import { disposeMaterialRoot } from './mui-runtime.mjs'
import { renderMarkup } from './render.mjs'
import { escapeUI, uiText } from './primitives.mjs'
import { plainGameText } from '../game-text.mjs'
if (typeof document !== 'undefined') {
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = new URL('./battle-last-spell.css', import.meta.url).href
  document.head.append(link)
}
export function createBattleLastSpell(root) {
  let host
  let name = ''
  let sequence = null
  let signature = ''
  return {
    update(state, { inBattle = state.mode === 'battle' } = {}) {
      if (!inBattle) {
        name = ''
        sequence = null
      }
      const event = state.battleCamera
      if (
        inBattle &&
        event?.kind === 'spell' &&
        event.sequence !== sequence &&
        String(event.label || '').trim()
      ) {
        sequence = event.sequence
        name = plainGameText(event.label).trim()
      }
      if (state.mode !== 'battle' || !name) {
        if (host) {
          disposeMaterialRoot(host, false)
          host.remove()
          host = undefined
          signature = ''
        }
        return
      }
      if (!host) {
        host = document.createElement('div')
        host.className = 'ui-battle-last-spell'
        root.querySelector('.mobile-play')?.append(host)
      }
      const label = uiText('Last spell', 'Dernier sort'),
        next = JSON.stringify([label, name])
      if (next === signature) return
      signature = next
      renderMarkup(
        host,
        `<p class="ui-battle-last-spell-label" role="status" aria-live="polite" aria-atomic="true"><span>${escapeUI(label)} :</span> <span data-last-spell-name>${escapeUI(name)}</span></p>`,
      )
    },
  }
}
