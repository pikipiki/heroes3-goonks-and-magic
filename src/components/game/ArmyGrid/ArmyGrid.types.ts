import type { SetupHeroArmySlot } from '../setup-hero.types'

export type ArmyGridProps = {
  slots: (SetupHeroArmySlot | undefined)[]
  title?: string | undefined
  selected?: number | undefined
  onSelect?: ((index: number) => void) | undefined
  onUpgrade?: () => void
  upgradeDisabled?: boolean
  upgradeReason?: string
}
