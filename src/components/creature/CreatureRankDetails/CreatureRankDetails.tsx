import {
  Chip,
  LinearProgress,
} from '../../../components/material/components.mjs'
import { CreatureRankBonuses } from '../CreatureRankBonuses/CreatureRankBonuses'
import './CreatureRankDetails.css'

import type { ReactElement } from 'react'
import type {
  CreatureRankDetailsProps,
  CreatureRankStatRow,
} from './CreatureRankDetails.types'

function renderStatRow({
  name,
  short,
  value,
  gain,
  progress,
}: CreatureRankStatRow): ReactElement {
  return (
    <div key={name}>
      <dt>
        <span className="ui-stat-full">{name}</span>
        <abbr className="ui-stat-short" title={name}>
          {short}
        </abbr>
      </dt>
      <dd>
        {value}
        {gain && (
          <Chip
            color={gain.tone}
            label={gain.label}
            size="small"
            variant="outlined"
          />
        )}
      </dd>
      <dd className="creature-rank__stat-progress">
        <LinearProgress
          aria-label={progress.label}
          className="ui-stat-compare__gauge"
          value={progress.value}
          valueBuffer={progress.buffer}
          variant="buffer"
        />
      </dd>
    </div>
  )
}

export function CreatureRankDetails({
  label,
  rows,
  bonuses: { label: bonusLabel, changes },
}: CreatureRankDetailsProps): ReactElement {
  const statRows = rows.map(renderStatRow)

  return (
    <>
      <dl
        className="creature-stats ui-stat-compare"
        data-ui-creature-stats
        data-compact="true"
        aria-label={label}
      >
        {statRows}
      </dl>
      <CreatureRankBonuses label={bonusLabel} changes={changes} />
    </>
  )
}
