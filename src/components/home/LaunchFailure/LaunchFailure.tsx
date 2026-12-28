import { Button, Typography } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { LaunchFailureProps } from './LaunchFailure.types'

export function LaunchFailure({
  title,
  message,
  restartLabel,
  restarting,
  onRestart,
}: LaunchFailureProps): ReactNode {
  return (
    <>
      <Typography component="h2" variant="h2">
        {title}
      </Typography>
      <Typography component="p" variant="body2">
        {message}
      </Typography>
      <Button type="button" disabled={restarting} onClick={onRestart}>
        {restartLabel}
      </Button>
    </>
  )
}
