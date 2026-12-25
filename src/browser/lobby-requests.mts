import { createLobbyChoices } from './lobby-choices.mjs'
import { createLobbyOptions } from './lobby-options.mjs'
import { createPlayerChoices } from './lobby-player-choices.mjs'
import { createWogOptions } from './wog-options.mjs'
import type { LobbyState } from './engine/lobby-schema.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { StateStore } from './engine/state-store.mjs'
import type { RequestedScenario } from './lobby-choices.mjs'
import type { LobbyScreenState } from './lobby-locks.mjs'
import type { MapRequestState } from './lobby-map-request.mjs'
import type { RandomMapDraft } from './random-map-draft.mjs'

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

export function createLobbyRequests({
  state,
  send,
  readEngine,
  onChange,
}: LobbyRequestOptions): LobbyRequests {
  const choices = createLobbyChoices(send)
  const players = createPlayerChoices(send)
  const rules = createWogOptions({ send, onChange: publish })
  let lobby: LobbyState = {}

  const options = createLobbyOptions({
    send,
    readScreen: state.read,
    readEngine,
    onChange,
  })

  const actions: LobbyActions = {
    chooseScenario: publishAfter(choices.chooseScenario),
    chooseTown: publishAfter(choices.chooseTown),
    chooseDifficulty: publishAfter(choices.chooseDifficulty),
    choosePlayerTown: publishAfter(players.chooseTown),
    choosePlayerIncome: publishAfter(players.chooseIncome),
    chooseRule: rules.choose,
    generateMap: options.generate,
  }

  function publish(): void {
    state.publish({
      lobby: players.show(lobby),
      ...choices.read(),
      ...rules.read(),
      ...options.read(),
    })
  }

  function publishAfter<Values extends readonly unknown[]>(
    order: (...values: Values) => void,
  ): (...values: Values) => void {
    function orderAndPublish(...values: Values): void {
      order(...values)
      publish()
    }

    return orderAndPublish
  }

  function settle(next: LobbyState): void {
    lobby = next
    players.settle(next)

    if (!options.read().generating && !rules.read().requestedRule) {
      choices.chooseFirstScenario(next)
    }

    choices.settle(next)
    publish()
  }

  function observe(next: MapRequestState, inLobby: boolean): boolean {
    if (inLobby) {
      rules.observe(next.wogOptions)
    } else {
      rules.forget()
    }

    return options.observe(next)
  }

  return {
    actions,
    observe,
    settle,
    forget: choices.forget,
    isStarting: options.isStarting,
    abandon: options.abandon,
  }
}
