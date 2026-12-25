import { progressionOrders } from './engine/hero-orders.mjs'
import { createStateStore } from './engine/state-store.mjs'
const NONE = -1
export function selectedIndex({ choices }) {
  return choices.findIndex(({ selected }) => selected)
}
function startingFamily({ choices }) {
  return (
    choices.find(({ selected }) => selected)?.familyId ??
    choices[0]?.familyId ??
    null
  )
}
function openedOn(dialog, query) {
  return {
    dialog,
    family: startingFamily(dialog),
    requested: null,
    confirming: false,
    query,
  }
}
function createActions(state, send) {
  function change(changes) {
    state.publish({ ...state.read(), ...changes })
  }
  function choose(index) {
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
  function chooseFamily(family) {
    const { choices } = state.read().dialog
    change({ family, confirming: false })
    choose(choices.findIndex(({ familyId }) => familyId === family))
  }
  function confirm() {
    const { dialog, requested, confirming } = state.read()
    const chosen = selectedIndex(dialog)
    if (chosen === NONE || requested !== null || confirming) {
      return
    }
    change({ confirming: true })
    progressionOrders.confirm(send, chosen, dialog.queryId)
  }
  function cancel() {
    progressionOrders.cancel(send, state.read().dialog.queryId)
  }
  return { choose, chooseFamily, confirm, cancel }
}
export function createProgressionSession(send, dialog, query) {
  const state = createStateStore(openedOn(dialog, query))
  function receive(received, receivedQuery) {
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
