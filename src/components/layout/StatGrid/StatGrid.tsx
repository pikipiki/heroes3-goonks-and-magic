import { Box } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { StatGridProps } from './StatGrid.types'

export function StatGrid({ label, stats }: StatGridProps): ReactNode {
  if (stats.length === 0) {
    return null
  }

  return (
    <Box component="dl" className="ui-stat-grid" aria-label={label}>
      {stats.map(({ name, value }) => (
        <Box key={name}>
          <Box component="dt">{name}</Box>
          <Box component="dd">{value}</Box>
        </Box>
      ))}
    </Box>
  )
}
