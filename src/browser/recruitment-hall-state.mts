import { createStateStore } from './engine/state-store.mjs'
import { findUnit, recruitMaximum } from './recruitment-stock.mjs'
import type { RecruitmentHallState } from './engine/recruitment-hall-schema.mjs'
import type { StateSource } from './engine/state-store.mjs'
import type { HallUnit, RecruitmentFamily } from './recruitment-stock.mjs'

export interface HallScreenState {
  readonly hall: RecruitmentHallState
  readonly families: readonly RecruitmentFamily[]
  readonly selectedId: number | null
  readonly amount: number
  readonly typed: string | null
  readonly pending: boolean
}

export interface HallStateStore extends StateSource<HallScreenState> {
  readonly change: (next: Partial<HallScreenState>) => void
  readonly reset: () => void
}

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
