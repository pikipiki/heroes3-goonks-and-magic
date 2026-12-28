import { Box } from '../../../components/material/components.mjs'

import type { ReactElement } from 'react'

import type { CreatureStatsProps } from './CreatureStats.types'

export function CreatureStats({ rows }: CreatureStatsProps): ReactElement {
  return (
    <Box component="dl" className="creature-stats" data-ui-creature-stats>
      {rows.map((statRow) => (
        <Box component="div" key={statRow.key}>
          <dt>
            {statRow.short !== null ? (
              <>
                <span className="ui-stat-full">{statRow.name}</span>
                <abbr className="ui-stat-short" title={statRow.name}>
                  {statRow.short}
                </abbr>
              </>
            ) : (
              statRow.name
            )}
          </dt>
          <dd>{statRow.value}</dd>
        </Box>
      ))}
    </Box>
  )
}
