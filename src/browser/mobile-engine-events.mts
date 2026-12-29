import { watchState } from './engine/engine-state.mjs'
import { checkBattleState } from './engine/state-check.mjs'

import type { EngineState } from './engine/engine-state.mjs'
import type {
  MobileEngineEvents,
  MobileEngineState,
} from './mobile-engine-events.types.mjs'

const MOBILE_NOTICE = 'goonk-notice'
const OUTSIDE_GAME = ['menu', 'lobby', 'load']

function isMobileEngineState(
  candidate: EngineState,
): candidate is MobileEngineState {
  return candidate !== null && typeof candidate.mode === 'string'
}

export function watchMobileEngine(events: MobileEngineEvents): () => void {
  function receive(next: EngineState): void {
    if (!isMobileEngineState(next)) {
      return
    }

    if (next.mode === 'battle') {
      checkBattleState(next)
    }

    if (next.mode === 'town') {
      events.warmTown(next)
    } else if (next.mode !== 'fort') {
      events.cancelTown(OUTSIDE_GAME.includes(next.mode))
    }

    events.receiveState(next, events.currentMode())
  }

  return watchState(receive)
}

export function watchMobileNotice(notify: (text: string) => void): () => void {
  function receive({ detail }: WindowEventMap['goonk-notice']): void {
    if (typeof detail === 'string') {
      notify(detail)
    }
  }

  function unsubscribe(): void {
    window.removeEventListener(MOBILE_NOTICE, receive)
  }

  window.addEventListener(MOBILE_NOTICE, receive)

  return unsubscribe
}
