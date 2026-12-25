import type { HallPreview } from './recruitment-hall-preview.mjs'
import type { HallStateStore } from './recruitment-hall-state.types.mjs'

export interface HallChoiceOptions {
  readonly state: HallStateStore
  readonly preview: HallPreview
  readonly inspect: (unitId: number) => void
}

export interface HallChoice {
  readonly select: (unitId: number) => void
  readonly press: (unitId: number) => void
  readonly forget: () => void
}

export interface FormPress {
  readonly unitId: number
  readonly time: number
}
