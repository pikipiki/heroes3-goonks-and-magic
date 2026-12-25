import { findUnit } from './recruitment-stock.mjs'
const DOUBLE_PRESS_LIMIT = 450
export function createHallChoice({ state, preview, inspect }) {
  let lastPress = null
  function select(unitId) {
    const { families, selectedId } = state.read()
    const unit = findUnit(families, unitId)
    if (!unit || unitId === selectedId) {
      return
    }
    preview.schedule(unit)
    state.change({ selectedId: unitId, amount: 1, typed: null })
  }
  function press(unitId) {
    const time = performance.now()
    const isSecondPress =
      lastPress?.unitId === unitId &&
      time - lastPress.time < DOUBLE_PRESS_LIMIT &&
      state.read().selectedId === unitId
    if (isSecondPress) {
      lastPress = null
      preview.cancel()
      inspect(unitId)
    } else {
      lastPress = { unitId, time }
      select(unitId)
    }
  }
  function forget() {
    lastPress = null
    preview.cancel()
  }
  return { select, press, forget }
}
