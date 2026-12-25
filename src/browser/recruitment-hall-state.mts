import { createStateStore } from './engine/state-store.mjs'
import { findUnit, recruitMaximum } from './recruitment-stock.mjs'
import type { HallUnit } from './recruitment-stock.mjs'
import type {
  HallScreenState,
  HallStateStore,
} from './recruitment-hall-state.types.mjs'

const EMPTY_HALL: HallScreenState = {
  hall: { turn: false, resources: [], armies: [], buildings: [] },
  families: [],
  selectedId: null,
  amount: 1,
  typed: null,
  pending: false,
}

export function selectedUnit({
  families,
  selectedId,
}: Pick<HallScreenState, 'families' | 'selectedId'>): HallUnit | undefined {
  return findUnit(families, selectedId)
}

function withValidAmount(screen: HallScreenState): HallScreenState {
  const maximum = recruitMaximum(selectedUnit(screen), screen.hall.resources)

  return {
    ...screen,
    amount: Math.min(maximum, Math.max(1, screen.amount)),
  }
}

export function createHallState(): HallStateStore {
  const { read, subscribe, publish } = createStateStore(EMPTY_HALL)

  function change(next: Partial<HallScreenState>): void {
    publish(withValidAmount({ ...read(), ...next }))
  }

  function reset(): void {
    publish(EMPTY_HALL)
  }

  return { read, subscribe, change, reset }
}
