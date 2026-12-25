import { createStateStore } from './engine/state-store.mjs'
import { findUnit, recruitMaximum } from './recruitment-stock.mjs'
const EMPTY_HALL = {
  hall: { turn: false, resources: [], armies: [], buildings: [] },
  families: [],
  selectedId: null,
  amount: 1,
  typed: null,
  pending: false,
}
export function selectedUnit({ families, selectedId }) {
  return findUnit(families, selectedId)
}
function withValidAmount(screen) {
  const maximum = recruitMaximum(selectedUnit(screen), screen.hall.resources)
  return {
    ...screen,
    amount: Math.min(maximum, Math.max(1, screen.amount)),
  }
}
export function createHallState() {
  const { read, subscribe, publish } = createStateStore(EMPTY_HALL)
  function change(next) {
    publish(withValidAmount({ ...read(), ...next }))
  }
  function reset() {
    publish(EMPTY_HALL)
  }
  return { read, subscribe, change, reset }
}
