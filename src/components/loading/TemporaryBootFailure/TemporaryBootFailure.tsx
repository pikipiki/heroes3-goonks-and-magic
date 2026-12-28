import { Button, Typography } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { TemporaryBootFailureProps } from './TemporaryBootFailure.types'

export function TemporaryBootFailure({
  message,
  retryLabel,
  onRetry,
}: TemporaryBootFailureProps): ReactNode {
  return (
    <>
      <Typography component="p" variant="body2">
        {message}
      </Typography>
      <Button
        type="button"
        variant="outlined"
        data-mui-component="Button"
        onClick={onRetry}
      >
        {retryLabel}
      </Button>
    </>
  )
}
