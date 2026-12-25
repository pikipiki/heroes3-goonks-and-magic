import { ScenarioTile } from '../../../components/lobby/ScenarioTile/ScenarioTile'
import { useScenarioPreview } from '../../../hooks/useScenarioPreview'
import type { ReactNode } from 'react'
import type { ScenarioTileContainerProps } from './ScenarioTileContainer.types'

const CATALOGUE_ONLY = { catalogueOnly: true }

export function ScenarioTileContainer({
  scenario,
  onChoose,
}: ScenarioTileContainerProps): ReactNode {
  const { preview, description } = useScenarioPreview(
    scenario.path,
    CATALOGUE_ONLY,
  )

  return (
    <ScenarioTile
      scenario={scenario}
      preview={preview}
      description={description}
      onChoose={onChoose}
    />
  )
}
