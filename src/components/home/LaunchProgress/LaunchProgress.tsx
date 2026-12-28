import {
  LinearProgress,
  Typography,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { LaunchProgressProps } from './LaunchProgress.types'

export function LaunchProgress({
  message,
  progressLabel,
}: LaunchProgressProps): ReactNode {
  return (
    <>
      <Typography component="p" variant="body2">
        {message}
      </Typography>
      <LinearProgress aria-label={progressLabel} />
    </>
  )
}
