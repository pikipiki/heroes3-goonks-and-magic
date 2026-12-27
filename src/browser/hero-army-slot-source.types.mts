import type { CreatureStatsUnit } from './ui/data-display.mjs'

export interface ArmySlotSourceUnit extends CreatureStatsUnit {
  readonly name: string
  readonly count?: number
}

export interface ArmySlotSourceOptions<Unit> {
  readonly selected: boolean
  readonly target: boolean
  readonly disabled: boolean
  readonly extraClass: string
  readonly slotMarker: string
  readonly ariaLabel: string
  readonly portrait: (unit: Unit) => Node | null
  readonly french: boolean
}
