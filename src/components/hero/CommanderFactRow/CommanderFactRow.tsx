import { Box } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { CommanderFactRowProps } from './CommanderFactRow.types'

export function CommanderFactRow({
  label,
  value,
  shortLabel,
}: CommanderFactRowProps): ReactNode {
  const hasShortLabel = typeof shortLabel === 'string'

  return (
    <Box component="div">
      <dt>
        {hasShortLabel ? (
          <>
            <span className="ui-stat-full">{label}</span>
            <abbr className="ui-stat-short" title={label}>
              {shortLabel}
            </abbr>
          </>
        ) : (
          label
        )}
      </dt>
      <dd>{value}</dd>
    </Box>
  )
}
