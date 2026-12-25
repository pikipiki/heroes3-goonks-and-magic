import type { LobbyState } from './engine/lobby-schema.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { StateStore } from './engine/state-store.types.mjs'
import type { RequestedScenario } from './lobby-choices.mjs'
import type { LobbyScreenState } from './lobby-locks.types.mjs'
import type { MapRequestState } from './lobby-map-request.mjs'
import type { RandomMapDraft } from './random-map-draft.types.mjs'

export interface LobbyActions {
  readonly chooseScenario: (scenario: RequestedScenario) => void
  readonly chooseTown: (town: number) => void
  readonly chooseDifficulty: (difficulty: number) => void
  readonly choosePlayerTown: (color: number, town: number) => void
  readonly choosePlayerIncome: (color: number, income: number) => void
  readonly chooseRule: (index: number, value: number) => void
  readonly generateMap: (draft: RandomMapDraft) => void
}

export interface LobbyRequestOptions {
  readonly state: StateStore<LobbyScreenState>
  readonly send: SendOrder
  readonly readEngine: () => MapRequestState
  readonly onChange: (state?: MapRequestState | null) => void
}

export interface LobbyRequests {
  readonly actions: LobbyActions
  readonly observe: (state: MapRequestState, inLobby: boolean) => boolean
  readonly settle: (lobby: LobbyState) => void
  readonly forget: () => void
  readonly isStarting: () => boolean
  readonly abandon: () => void
}
