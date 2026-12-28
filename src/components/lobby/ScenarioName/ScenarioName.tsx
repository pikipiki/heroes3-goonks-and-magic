import { Box } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { ScenarioNameProps } from './ScenarioName.types'

export function ScenarioName({
  name,
  randomMap,
}: ScenarioNameProps): ReactNode {
  if (randomMap) {
    return name
  }

  return (
    <Box component="bdi" translate="no">
      {name}
    </Box>
  )
}
