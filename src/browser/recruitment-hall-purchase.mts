import { createOrderWait } from './engine/order-wait.mjs'
import { recruitmentOrders } from './engine/town-orders.mjs'
import { selectedUnit } from './recruitment-hall-state.mjs'
import { findUnit } from './recruitment-stock.mjs'
import type { HallScreenState } from './recruitment-hall-state.types.mjs'
import type {
  ExpectedPurchase,
  HallPurchase,
  HallPurchaseOptions,
} from './recruitment-hall-purchase.types.mjs'

const ANSWER_LIMIT = 5000

function isAnswered(
  { hall, families }: HallScreenState,
  { unitId, count, armies }: ExpectedPurchase,
): boolean {
  return (
    findUnit(families, unitId)?.count !== count ||
    JSON.stringify(hall.armies) !== armies
  )
}

export function createHallPurchase({
  state,
  preview,
  send,
}: HallPurchaseOptions): HallPurchase {
  const answer = createOrderWait<ExpectedPurchase, HallScreenState>({
    isObserved: isAnswered,
    lifetime: ANSWER_LIMIT,
  })

  function purchase(): void {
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

  function settle(): void {
    if (answer.settle(state.read())) {
      state.change({ pending: false })
    }
  }

  return { purchase, settle, forget: answer.forget }
}
