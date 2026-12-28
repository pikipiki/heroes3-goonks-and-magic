import { Box } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { TownBuildingPrerequisiteProps } from './TownBuildingPrerequisite.types'

export function TownBuildingPrerequisite({
  instruction,
  buildingName,
}: TownBuildingPrerequisiteProps): ReactNode {
  return (
    <Box component="div" className="building-prerequisite">
      <strong>{instruction}</strong>
      <span>{buildingName}</span>
    </Box>
  )
}
