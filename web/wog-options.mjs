import { lobbyOrders } from './engine/game-orders.mjs'
import { createTimer } from './timed-wait.mjs'
import { unconfirmedText } from './wog-options-markup.mjs'
import { createWogOptionsPanel } from './wog-options-panel.mjs'
const answerLimit = 10000
const fewestRules = 6
const isLobby = ({ mode }) => mode === 'lobby'
function editableChoices(state) {
  const { wogOptions, wogOptionsEditable } = state
  return isLobby(state) &&
    wogOptionsEditable &&
    wogOptions &&
    wogOptions.length >= fewestRules
    ? wogOptions
    : null
}
export function createWogOptions({ menu, command, onChange }) {
  const panel = createWogOptionsPanel(menu, choose)
  const answer = createTimer(answerLimit, () => {
    finish(unconfirmedText())
    onChange()
  })
  let pending = null
  let error = ''
  function finish(message = '') {
    if (pending) panel.beginAnchor()
    answer.stop()
    pending = null
    error = message
  }
  function choose(request) {
    if (pending) return
    pending = request
    error = ''
    answer.start()
    onChange()
    lobbyOrders.setWogRule(command, request.index, request.value)
  }
  return {
    get pending() {
      return pending !== null
    },
    observe(state) {
      const confirmed =
        pending && state.wogOptions?.[pending.index] === pending.value
      if (!isLobby(state) || confirmed) finish()
    },
    update(state, busy = false) {
      const choices = editableChoices(state)
      if (!choices) {
        panel.unmount(isLobby(state))
        return
      }
      const blocked = busy || !state.lobbyReady
      panel.paint({ choices, blocked, pending, error })
    },
  }
}
