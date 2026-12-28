import { Typography } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { HostedLibraryTitleProps } from './HostedLibraryTitle.types'

export function HostedLibraryTitle({
  label,
}: HostedLibraryTitleProps): ReactNode {
  return (
    <Typography variant="h3" component="h3" tabIndex={-1}>
      {label}
    </Typography>
  )
}
