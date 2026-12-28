import { Box } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { AssetDownloadRowProps } from './AssetDownloadRow.types'

export function AssetDownloadRow({
  filename,
  fullPath,
  progressLabel,
}: AssetDownloadRowProps): ReactNode {
  return (
    <Box component="li" data-mui-component="Box">
      <span title={fullPath} aria-label={fullPath}>
        {filename}
      </span>
      <small>{progressLabel}</small>
    </Box>
  )
}
