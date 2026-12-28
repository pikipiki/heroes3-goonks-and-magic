import type { StateSource } from '../../../browser/engine/state-store.types.mjs'
import type { HeroArtifactInventoryProps } from '../../../components/hero/HeroArtifactInventory/HeroArtifactInventory.types'

export interface HeroArtifactInventoryContainerProps {
  readonly state: StateSource<HeroArtifactInventoryProps['view']>
  readonly selectSlot: HeroArtifactInventoryProps['selectSlot']
}
