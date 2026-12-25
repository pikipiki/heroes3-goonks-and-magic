import { progressionOrders } from './engine/hero-orders.mjs'
import { createStateStore } from './engine/state-store.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { ProgressionState } from './engine/progression-schema.mjs'
import type { StateStore } from './engine/state-store.types.mjs'
import type {
  ProgressionActions,
  ProgressionScreenState,
  ProgressionSession,
} from './progression-session.types.mjs'

const NONE = -1

export function selectedIndex({ choices }: ProgressionState): number {
  return choices.findIndex(({ selected }) => selected)
}

function startingFamily({ choices }: ProgressionState): number | null {
  return (
    choices.find(({ selected }) => selected)?.familyId ??
    choices[0]?.familyId ??
    null
  )
}

function openedOn(
  dialog: ProgressionState,
  query: string,
): ProgressionScreenState {
  return {
    dialog,
    family: startingFamily(dialog),
    requested: null,
    confirming: false,
    query,
  }
}

function createActions(
  state: StateStore<ProgressionScreenState>,
  send: SendOrder,
): ProgressionActions {
  function change(changes: Partial<ProgressionScreenState>): void {
    state.publish({ ...state.read(), ...changes })
  }

  function choose(index: number): void {
    const { dialog } = state.read()

    if (!dialog.choices[index]?.selectable) {
      return
    }

    change({
      requested: selectedIndex(dialog) === index ? null : index,
      confirming: false,
    })
    progressionOrders.select(send, index, dialog.queryId)
  }

  function chooseFamily(family: number): void {
    const { choices } = state.read().dialog

    change({ family, confirming: false })
    choose(choices.findIndex(({ familyId }) => familyId === family))
  }

  function confirm(): void {
    const { dialog, requested, confirming } = state.read()
    const chosen = selectedIndex(dialog)

    if (chosen === NONE || requested !== null || confirming) {
      return
    }

    change({ confirming: true })
    progressionOrders.confirm(send, chosen, dialog.queryId)
  }

  function cancel(): void {
    progressionOrders.cancel(send, state.read().dialog.queryId)
  }

  return { choose, chooseFamily, confirm, cancel }
}

export function createProgressionSession(
  send: SendOrder,
  dialog: ProgressionState,
  query: string,
): ProgressionSession {
  const state = createStateStore(openedOn(dialog, query))

  function receive(received: ProgressionState, receivedQuery: string): void {
    const current = state.read()

    if (current.query !== receivedQuery) {
      state.publish(openedOn(received, receivedQuery))

      return
    }

    const { requested } = current

    state.publish({
      ...current,
      dialog: received,
      requested: requested === selectedIndex(received) ? null : requested,
      confirming: false,
    })
  }

  return { state, actions: createActions(state, send), receive }
}
