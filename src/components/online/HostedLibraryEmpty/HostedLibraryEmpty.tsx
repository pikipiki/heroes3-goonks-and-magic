import { Typography } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { HostedLibraryEmptyProps } from './HostedLibraryEmpty.types'

export function HostedLibraryEmpty({
  message,
}: HostedLibraryEmptyProps): ReactNode {
  return (
    <Typography component="p" variant="body2" data-library-empty>
      {message}
    </Typography>
  )
}
