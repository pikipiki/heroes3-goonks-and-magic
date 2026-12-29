import type { EngineState } from './engine/engine-state.mjs'

export type MobileEngineState = NonNullable<EngineState> & {
  readonly mode: string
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
