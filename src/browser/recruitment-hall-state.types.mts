import type { RecruitmentHallState } from './engine/recruitment-hall-schema.mjs'
import type { StateSource } from './engine/state-store.types.mjs'
import type { RecruitmentFamily } from './recruitment-stock.mjs'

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
