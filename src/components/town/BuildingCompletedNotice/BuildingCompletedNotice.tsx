import { Box } from '../../../components/material/components.mjs'

import type { ReactElement } from 'react'
import type { BuildingCompletedNoticeProps } from './BuildingCompletedNotice.types'

export function BuildingCompletedNotice({
  label,
  creatureName,
}: BuildingCompletedNoticeProps): ReactElement {
  return (
    <Box component="p" role="status" className="building-completed">
      <span>{label}</span>
      {' · '}
      {creatureName}
    </Box>
  )
}
