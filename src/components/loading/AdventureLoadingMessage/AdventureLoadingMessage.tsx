import {
  LinearProgress,
  Typography,
} from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { AdventureLoadingMessageProps } from './AdventureLoadingMessage.types'

export function AdventureLoadingMessage({
  message,
}: AdventureLoadingMessageProps): ReactNode {
  return (
    <>
      <Typography component="p" variant="body2">
        {message}
      </Typography>
      <LinearProgress aria-label={message} />
    </>
  )
}
