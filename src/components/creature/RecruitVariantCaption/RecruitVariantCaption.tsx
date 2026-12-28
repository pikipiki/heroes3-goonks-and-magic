import { Box } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { RecruitVariantCaptionProps } from './RecruitVariantCaption.types'

export function RecruitVariantCaption({
  creatureName,
  rankLabel,
}: RecruitVariantCaptionProps): ReactNode {
  return (
    <>
      <Box component="span" className="variant-name">
        {creatureName}
      </Box>
      {rankLabel !== undefined ? (
        <small className="variant-rank">{rankLabel}</small>
      ) : null}
    </>
  )
}
