import { creatureOrders } from './engine/town-orders.mjs'
import { createHallChoice } from './recruitment-hall-choice.mjs'
import { createPreview } from './recruitment-hall-preview.mjs'
import { createHallPurchase } from './recruitment-hall-purchase.mjs'
import { createHallState, selectedUnit } from './recruitment-hall-state.mjs'
import {
  missingBuildingOf,
  preferredUnit,
  recruitmentFamilies,
} from './recruitment-stock.mjs'
export function createHallSession({
  send,
  openBuildings,
  recruitAll,
  rememberPlace,
}) {
  const state = createHallState()
  const preview = createPreview(send)
  const choice = createHallChoice({ state, preview, inspect })
  const recruitment = createHallPurchase({ state, preview, send })
  function inspect(unitId) {
    rememberPlace()
    creatureOrders.inspect(send, unitId)
  }
  function changeAmount(amount) {
    state.change({ amount, typed: null })
  }
  function typeAmount(typed) {
    state.change({ amount: Math.floor(Number(typed) || 0), typed })
  }
  function leaveAmount() {
    state.change({ typed: null })
  }
  function unlock() {
    const screen = state.read()
    const unit = selectedUnit(screen)
    const buildingId = unit && missingBuildingOf(screen.hall, unit)
    if (unit && buildingId !== undefined) {
      openBuildings(buildingId, unit.name, unit.id)
    }
  }
  function close() {
    creatureOrders.close(send)
  }
  function receive(hall) {
    const { selectedId } = state.read()
    const families = recruitmentFamilies(hall)
    const shown =
      selectedUnit({ families, selectedId }) ?? preferredUnit(families)
    state.change({ hall, families })
    recruitment.settle()
    if (shown) {
      choice.select(shown.id)
    }
  }
  function forget() {
    choice.forget()
    recruitment.forget()
    state.reset()
  }
  return {
    state,
    actions: {
      select: choice.select,
      press: choice.press,
      inspect,
      changeAmount,
      typeAmount,
      leaveAmount,
      purchase: recruitment.purchase,
      unlock,
      recruitAll,
      close,
    },
    receive,
    settle: recruitment.settle,
    forget,
  }
}
