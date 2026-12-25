import { createOrderWait } from './engine/order-wait.mjs'
import { recruitmentOrders } from './engine/town-orders.mjs'
import { selectedUnit } from './recruitment-hall-state.mjs'
import { findUnit } from './recruitment-stock.mjs'
const ANSWER_LIMIT = 5000
function isAnswered({ hall, families }, { unitId, count, armies }) {
  return (
    findUnit(families, unitId)?.count !== count ||
    JSON.stringify(hall.armies) !== armies
  )
}
export function createHallPurchase({ state, preview, send }) {
  const answer = createOrderWait({
    isObserved: isAnswered,
    lifetime: ANSWER_LIMIT,
  })
  function purchase() {
    const screen = state.read()
    const unit = selectedUnit(screen)
    if (!unit) {
      return
    }
    const { id: unitId, level, count } = unit
    preview.cancel()
    recruitmentOrders.selectCreature(send, level, unitId)
    answer.begin({ unitId, count, armies: JSON.stringify(screen.hall.armies) })
    state.change({ pending: true })
    recruitmentOrders.recruitCreatures(send, level, unitId, screen.amount)
  }
  function settle() {
    if (answer.settle(state.read())) {
      state.change({ pending: false })
    }
  }
  return { purchase, settle, forget: answer.forget }
}
