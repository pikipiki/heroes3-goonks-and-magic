import { plainGameText } from '../game-text.mjs'
import { getLanguage } from '../locale-state.mjs'
import {
  disposeMaterialRoot,
  readMessage,
  showBattleLastSpellLabel,
} from './mui-runtime.mjs'

import type {
  BattleLastSpell,
  LastSpellOptions,
  LastSpellState,
} from './battle-last-spell.types.mjs'

if (typeof document !== 'undefined') {
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = new URL('./battle-last-spell.css', import.meta.url).href
  document.head.append(link)
}

export function createBattleLastSpell(root: Element): BattleLastSpell {
  let host: HTMLElement | undefined
  let name = ''
  let sequence: number | null | undefined = null
  let signature = ''

  function update(
    state: LastSpellState,
    { inBattle = state.mode === 'battle' }: LastSpellOptions = {},
  ): void {
    if (!inBattle) {
      name = ''
      sequence = null
    }

    const event = state.battleCamera
    const isSpell = inBattle && event?.kind === 'spell'
    const hasNewSequence = isSpell && event.sequence !== sequence
    if (hasNewSequence && String(event.label || '').trim()) {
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

    const label = readMessage('battle.lastSpell', getLanguage())
    const next = JSON.stringify([label, name])
    if (next === signature) {
      return
    }

    signature = next
    showBattleLastSpellLabel(host, { label, spellName: name })
  }

  return { update }
}
