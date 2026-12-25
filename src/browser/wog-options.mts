import { lobbyOrders } from './engine/game-orders.mjs'
import { createTimer } from './timed-wait.mjs'
import { unconfirmedText } from './wog-options-markup.mjs'
import { createWogOptionsPanel } from './wog-options-panel.mjs'
import type { RuleRequest } from './wog-options-panel.mjs'

export interface WogLobbyState {
  readonly mode?: string
  readonly lobbyReady?: boolean
  readonly wogOptionsEditable?: boolean
  readonly wogOptions?: readonly number[] | null
}

export interface WogOptionsSettings {
  readonly menu: HTMLElement
  readonly command: (action: number, index: number, value: number) => void
  readonly onChange: () => void
}

const answerLimit = 10000
const fewestRules = 6

const isLobby = ({ mode }: WogLobbyState) => mode === 'lobby'

function editableChoices(state: WogLobbyState) {
  const { wogOptions, wogOptionsEditable } = state

  return isLobby(state) &&
    wogOptionsEditable &&
    wogOptions &&
    wogOptions.length >= fewestRules
    ? wogOptions
    : null
}

export function createWogOptions({
  menu,
  command,
  onChange,
}: WogOptionsSettings) {
  const panel = createWogOptionsPanel(menu, choose)
  const answer = createTimer(answerLimit, () => {
    finish(unconfirmedText())
    onChange()
  })
  let pending: RuleRequest | null = null
  let error = ''

  function finish(message = '') {
    if (pending) panel.beginAnchor()

    answer.stop()
    pending = null
    error = message
  }

  function choose(request: RuleRequest) {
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
    observe(state: WogLobbyState) {
      const confirmed =
        pending && state.wogOptions?.[pending.index] === pending.value
      if (!isLobby(state) || confirmed) finish()
    },
    update(state: WogLobbyState, busy = false) {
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
