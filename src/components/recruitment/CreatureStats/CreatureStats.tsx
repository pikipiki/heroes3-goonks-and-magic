import { Box } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { CreatureStatsProps } from './CreatureStats.types'

export function CreatureStats({ stats }: CreatureStatsProps): ReactNode {
  return (
    <Box component="dl" className="creature-stats" data-ui-creature-stats>
      {stats.map(({ name, short, value }) => (
        <Box key={name}>
          <Box component="dt">
            <Box component="abbr" className="ui-stat-short" title={name}>
              {short}
            </Box>
          </Box>
          <Box component="dd">{value}</Box>
        </Box>
      ))}
    </Box>
  )
}
