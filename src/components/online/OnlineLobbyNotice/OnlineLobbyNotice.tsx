import { Typography } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { OnlineLobbyNoticeProps } from './OnlineLobbyNotice.types'

export function OnlineLobbyNotice({
  kind,
  message,
}: OnlineLobbyNoticeProps): ReactNode {
  if (kind === 'scenarios') {
    return (
      <Typography
        component="p"
        variant="body2"
        role="status"
        data-online-scenario-loading
      >
        {message}
      </Typography>
    )
  }

  return (
    <Typography component="p" variant="body2" data-no-players>
      {message}
    </Typography>
  )
}
