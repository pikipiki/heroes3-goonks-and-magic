import { Box, Typography } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { StorageIdentityProps } from './StorageIdentity.types'

export function StorageIdentity({
  name,
  place,
  hostname,
}: StorageIdentityProps): ReactNode {
  return (
    <Box component="section" className="storage-identity">
      <Box component="strong">{name}</Box>
      <Typography component="p" variant="body2">
        {place}
      </Typography>
      <Box component="code" className="storage-site">
        {hostname}
      </Box>
    </Box>
  )
}
