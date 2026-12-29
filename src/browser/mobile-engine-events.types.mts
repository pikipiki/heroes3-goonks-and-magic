import type { createActionFeedback } from './action-feedback.mjs'
import type { EngineState } from './engine/engine-state.mjs'
import type { createHeroExchange } from './hero-exchange.mjs'
import type { createLoadingState } from './loading-state.mjs'
import type { createLobbySetup } from './lobby-setup.mjs'
import type { createMenuLaunch } from './menu-launch.mjs'

export type MobileEngineState = NonNullable<EngineState> & {
  readonly mode: string
}

declare global {
  interface Window {
    goonkMobileState?: MobileEngineState
  }
}

export interface MobileEngineEvents {
  readonly currentMode: () => string
  readonly warmTown: (state: MobileEngineState) => void
  readonly cancelTown: (leaveGame: boolean) => void
  readonly receiveState: (
    state: MobileEngineState,
    previousMode: string,
  ) => void
}

export type MobileStateGate = (
  state: MobileEngineState,
  refresh: boolean,
) => boolean

export interface MobileStateGateOptions {
  readonly root: HTMLElement
  readonly lobby: Pick<
    ReturnType<typeof createLobbySetup>,
    'observe' | 'isStarting' | 'abandon'
  >
  readonly loading: Pick<ReturnType<typeof createLoadingState>, 'update'>
  readonly feedback: Pick<
    ReturnType<typeof createActionFeedback>,
    'clear' | 'starting' | 'observe'
  >
  readonly launch: Pick<ReturnType<typeof createMenuLaunch>, 'observe'>
  readonly exchange: Pick<ReturnType<typeof createHeroExchange>, 'hold'>
  readonly notify: (message: string, duration: number) => void
  readonly syncScene: () => void
}
