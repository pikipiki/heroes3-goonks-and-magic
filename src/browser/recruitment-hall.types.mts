import type { PreviewSource } from './creature-view-paint.mjs'
import type { CreatureViewState } from './creature-view-state.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { OpenBuildings } from './recruitment-hall-session.types.mjs'

export interface RecruitmentHallOptions {
  readonly root: HTMLElement
  readonly command: SendOrder
  readonly openBuildings: OpenBuildings
}

export interface RecruitmentHall {
  readonly panel: HTMLElement
  readonly update: (frame: CreatureViewState) => void
  readonly paint: (source: PreviewSource) => boolean
  readonly focusUnit: (unitId: number) => void
}
