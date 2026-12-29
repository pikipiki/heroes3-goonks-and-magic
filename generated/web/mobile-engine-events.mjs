import { watchState } from './engine/engine-state.mjs'
import { checkBattleState } from './engine/state-check.mjs'
const MOBILE_NOTICE = 'goonk-notice'
const OUTSIDE_GAME = ['menu', 'lobby', 'load']
function isMobileEngineState(candidate) {
  return candidate !== null && typeof candidate.mode === 'string'
}
export function watchMobileEngine(events) {
  function receive(next) {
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
export function watchMobileNotice(notify) {
  function receive({ detail }) {
    if (typeof detail === 'string') {
      notify(detail)
    }
  }
  function unsubscribe() {
    window.removeEventListener(MOBILE_NOTICE, receive)
  }
  window.addEventListener(MOBILE_NOTICE, receive)
  return unsubscribe
}
