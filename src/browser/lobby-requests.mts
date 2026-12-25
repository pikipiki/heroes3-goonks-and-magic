import { createLobbyChoices } from './lobby-choices.mjs'
import { createLobbyOptions } from './lobby-options.mjs'
import { createPlayerChoices } from './lobby-player-choices.mjs'
import { createWogOptions } from './wog-options.mjs'
import type { LobbyState } from './engine/lobby-schema.mjs'
import type { MapRequestState } from './lobby-map-request.mjs'
import type {
  LobbyActions,
  LobbyRequestOptions,
  LobbyRequests,
} from './lobby-requests.types.mjs'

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
