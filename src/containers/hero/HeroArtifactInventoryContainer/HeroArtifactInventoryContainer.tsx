import { HeroArtifactInventory } from '../../../components/hero/HeroArtifactInventory/HeroArtifactInventory'
import { useSource } from '../../../hooks/useSource'
import type { ReactNode } from 'react'
import type { HeroArtifactInventoryContainerProps } from './HeroArtifactInventoryContainer.types'

export function HeroArtifactInventoryContainer({
  state,
  selectSlot,
}: HeroArtifactInventoryContainerProps): ReactNode {
  const view = useSource(state)

  return <HeroArtifactInventory view={view} selectSlot={selectSlot} />
}
