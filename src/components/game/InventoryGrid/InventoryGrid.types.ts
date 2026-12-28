import type { SetupHeroInventorySlot } from '../setup-hero.types'

export type InventoryGridProps = {
  slots: SetupHeroInventorySlot[]
  selected?: string | number | undefined
  onSelect?: ((index: string | number) => void) | undefined
  label?: string
}
