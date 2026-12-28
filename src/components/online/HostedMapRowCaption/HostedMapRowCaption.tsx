import { Box } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { HostedMapRowCaptionProps } from './HostedMapRowCaption.types'

const CHECK_MARK = '✓'

export function HostedMapRowCaption({
  mapName,
  metadataLabel,
  selected,
}: HostedMapRowCaptionProps): ReactNode {
  return (
    <>
      <Box component="span" className="lobby-choice-copy">
        <span className="lobby-choice-name" translate="no">
          {mapName}
        </span>
        <small className="lobby-map-meta">{metadataLabel}</small>
      </Box>
      <span className="lobby-choice-check" aria-hidden="true">
        {selected ? CHECK_MARK : null}
      </span>
    </>
  )
}
