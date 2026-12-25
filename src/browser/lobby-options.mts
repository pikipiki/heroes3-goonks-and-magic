import { lobbyLocks } from './lobby-locks.mjs'
import { createMapRequest } from './lobby-map-request.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { LobbyScreenState } from './lobby-locks.types.mjs'
import type {
  MapRequestFailure,
  MapRequestState,
} from './lobby-map-request.mjs'
import type { RandomMapDraft } from './random-map-draft.types.mjs'

export interface LobbyOptionsSettings {
  readonly send: SendOrder
  readonly readScreen: () => LobbyScreenState
  readonly readEngine: () => MapRequestState
  readonly onChange: (state?: MapRequestState | null) => void
}

export interface MapGeneration {
  readonly generating: boolean
  readonly failure: MapRequestFailure | null
}

export interface LobbyOptions {
  readonly read: () => MapGeneration
  readonly isStarting: () => boolean
  readonly observe: (state: MapRequestState) => boolean
  readonly abandon: () => void
  readonly generate: (draft: RandomMapDraft) => void
}

const RANDOM_TOWN = -1

export function createLobbyOptions({
  send,
  readScreen,
  readEngine,
  onChange,
}: LobbyOptionsSettings): LobbyOptions {
  const request = createMapRequest({
    getState: readEngine,
    isBlocked,
    command: send,
    onChange,
  })

  function isBlocked(): boolean {
    return lobbyLocks(readScreen()).generate
  }

  function read(): MapGeneration {
    return { generating: request.pending, failure: request.failure }
  }

  function isStarting(): boolean {
    return request.starting
  }

  function generate(draft: RandomMapDraft): void {
    const { players, humans, size, underground } = draft
    const { lobby, requestedTown } = readScreen()
    const town = requestedTown ?? lobby.selectedFaction ?? RANDOM_TOWN

    request.generate([players, humans, size, underground ? 1 : 0, town])
  }

  return {
    read,
    isStarting,
    observe: request.observe,
    abandon: request.abandon,
    generate,
  }
}
