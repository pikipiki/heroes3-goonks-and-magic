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
import type { RecruitmentHallState } from './engine/recruitment-hall-schema.mjs'
import type {
  HallSession,
  HallSessionOptions,
} from './recruitment-hall-session.types.mjs'

export function createHallSession({
  send,
  openBuildings,
  recruitAll,
  rememberPlace,
}: HallSessionOptions): HallSession {
  const state = createHallState()
  const preview = createPreview(send)
  const choice = createHallChoice({ state, preview, inspect })
  const recruitment = createHallPurchase({ state, preview, send })

  function inspect(unitId: number): void {
    rememberPlace()
    creatureOrders.inspect(send, unitId)
  }

  function changeAmount(amount: number): void {
    state.change({ amount, typed: null })
  }

  function typeAmount(typed: string): void {
    state.change({ amount: Math.floor(Number(typed) || 0), typed })
  }

  function leaveAmount(): void {
    state.change({ typed: null })
  }

  function unlock(): void {
    const screen = state.read()
    const unit = selectedUnit(screen)
    const buildingId = unit && missingBuildingOf(screen.hall, unit)

    if (unit && buildingId !== undefined) {
      openBuildings(buildingId, unit.name, unit.id)
    }
  }

  function close(): void {
    creatureOrders.close(send)
  }

  function receive(hall: RecruitmentHallState): void {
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

  function forget(): void {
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
