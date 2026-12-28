import { Typography } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { TownBuildingNoticeProps } from './TownBuildingNotice.types'

export function TownBuildingNotice({
  message,
}: TownBuildingNoticeProps): ReactNode {
  return (
    <Typography component="p" variant="body2">
      {message}
    </Typography>
  )
}
