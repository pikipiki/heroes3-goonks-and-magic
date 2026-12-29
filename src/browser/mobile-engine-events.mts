import { enableDisplay } from './engine/engine-gate.mjs'
import { watchState } from './engine/engine-state.mjs'
import { checkBattleState } from './engine/state-check.mjs'
import { getLanguage } from './locale-state.mjs'
import { readMessage } from './ui/mui-runtime.mjs'

import type { EngineState } from './engine/engine-state.mjs'
import type {
  MobileEngineEvents,
  MobileEngineState,
  MobileStateGate,
  MobileStateGateOptions,
} from './mobile-engine-events.types.mjs'

const MOBILE_NOTICE = 'goonk-notice'
const OUTSIDE_GAME = ['menu', 'lobby', 'load']
const FAILED_LAUNCH_NOTICE_DURATION = 10_000
const MOBILE_DISPLAY = 1
const DISPLAY_RECEIPT_INTERVAL = 250

export function requestMobileDisplay(): void {
  const receipt = setInterval(enable, DISPLAY_RECEIPT_INTERVAL)

  function enable(): void {
    enableDisplay(MOBILE_DISPLAY)
    if (window.goonkMobileState) {
      clearInterval(receipt)
    }
  }
}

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

export function createMobileStateGate({
  root,
  lobby,
  loading,
  feedback,
  launch,
  exchange,
  notify,
  syncScene,
}: MobileStateGateOptions): MobileStateGate {
  function holdsState(next: MobileEngineState, refresh: boolean): boolean {
    const lobbyHeld = !refresh && lobby.observe(next)
    const starting = feedback.starting || lobby.isStarting()
    if (loading.update(next, { starting })) {
      feedback.clear()
      lobby.abandon()
      const message = readMessage('mobileShell.launchFailed', getLanguage())
      notify(message, FAILED_LAUNCH_NOTICE_DURATION)
    }

    if (root.dataset.uiLoading === 'true') {
      syncScene()
    }

    const waitingOnMenu = feedback.starting && next.mode === 'menu'
    if (lobbyHeld || waitingOnMenu) {
      return true
    }

    feedback.observe(next)
    launch.observe(next)

    return exchange.hold(next)
  }

  return holdsState
}
