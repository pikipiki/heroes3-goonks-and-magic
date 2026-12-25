import { createLobbyChoices } from './lobby-choices.mjs'
import { createLobbyOptions } from './lobby-options.mjs'
import { createPlayerChoices } from './lobby-player-choices.mjs'
import { createWogOptions } from './wog-options.mjs'
export function createLobbyRequests({ state, send, readEngine, onChange }) {
  const choices = createLobbyChoices(send)
  const players = createPlayerChoices(send)
  const rules = createWogOptions({ send, onChange: publish })
  let lobby = {}
  const options = createLobbyOptions({
    send,
    readScreen: state.read,
    readEngine,
    onChange,
  })
  const actions = {
    chooseScenario: publishAfter(choices.chooseScenario),
    chooseTown: publishAfter(choices.chooseTown),
    chooseDifficulty: publishAfter(choices.chooseDifficulty),
    choosePlayerTown: publishAfter(players.chooseTown),
    choosePlayerIncome: publishAfter(players.chooseIncome),
    chooseRule: rules.choose,
    generateMap: options.generate,
  }
  function publish() {
    state.publish({
      lobby: players.show(lobby),
      ...choices.read(),
      ...rules.read(),
      ...options.read(),
    })
  }
  function publishAfter(order) {
    function orderAndPublish(...values) {
      order(...values)
      publish()
    }
    return orderAndPublish
  }
  function settle(next) {
    lobby = next
    players.settle(next)
    if (!options.read().generating && !rules.read().requestedRule) {
      choices.chooseFirstScenario(next)
    }
    choices.settle(next)
    publish()
  }
  function observe(next, inLobby) {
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
