import { Box } from '../../../ui/components.mjs'

import type { ReactElement } from 'react'

import type { CreatureStatsProps } from './CreatureStats.types'

export function CreatureStats({ rows }: CreatureStatsProps): ReactElement {
  return (
    <Box component="dl" className="creature-stats" data-ui-creature-stats>
      {rows.map((row) => (
        <Box component="div" key={row.key}>
          <dt>
            {row.short !== null ? (
              <>
                <span className="ui-stat-full">{row.name}</span>
                <abbr className="ui-stat-short" title={row.name}>
                  {row.short}
                </abbr>
              </>
            ) : (
              row.name
            )}
          </dt>
          <dd>{row.value}</dd>
        </Box>
      ))}
    </Box>
  )
}
