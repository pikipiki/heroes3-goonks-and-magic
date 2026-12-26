import type { StateSource } from '../../../browser/engine/state-store.types.mjs'
import type { HeroArmySlotProps } from '../HeroArmySlot/HeroArmySlot.types'

export interface HeroArmyPanelState {
  readonly slots: readonly HeroArmySlotProps[]
  readonly upgradeLabel: string
  readonly upgradeDisabled: boolean
}

export interface HeroArmyPanelProps {
  readonly state: StateSource<HeroArmyPanelState>
  readonly onUpgradeAll: () => void
}
