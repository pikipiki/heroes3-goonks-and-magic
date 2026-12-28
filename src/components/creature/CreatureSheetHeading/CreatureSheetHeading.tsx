import { Box } from '../../../components/material/components.mjs'

import type { ReactElement } from 'react'
import type { CreatureSheetHeadingProps } from './CreatureSheetHeading.types'

export function CreatureSheetHeading({
  name,
  stackCount,
}: CreatureSheetHeadingProps): ReactElement {
  const countLabel = stackCount === undefined ? undefined : `× ${stackCount}`

  return (
    <>
      {name}
      {countLabel === undefined ? null : (
        <>
          {' '}
          <Box component="span" className="creature-stack-count">
            {countLabel}
          </Box>
        </>
      )}
    </>
  )
}
