import { Typography } from '../../../ui/components.mjs'

import type { ReactNode } from 'react'
import type { TroopActionsStatusProps } from './TroopActionsStatus.types'

export function TroopActionsStatus({
  message,
}: TroopActionsStatusProps): ReactNode {
  return (
    <Typography component="p" variant="body2" role="status">
      {message}
    </Typography>
  )
}
