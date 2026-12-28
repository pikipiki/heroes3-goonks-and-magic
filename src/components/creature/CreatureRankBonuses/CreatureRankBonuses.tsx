import { Box, Chip } from '../../../components/material/components.mjs'

import type { ReactElement } from 'react'
import type { CreatureRankBonusesProps } from './CreatureRankBonuses.types'

export function CreatureRankBonuses({
  label,
  changes,
}: CreatureRankBonusesProps): ReactElement | null {
  if (changes.length === 0) {
    return null
  }

  const chips = changes.map((change, position): ReactElement => {
    const stableKey = change.key ?? `${change.tone}-${change.label}-${position}`

    return (
      <Chip
        key={stableKey}
        label={change.label}
        color={change.tone}
        size="small"
        variant="outlined"
      />
    )
  })

  return (
    <Box className="creature-rank__bonuses" aria-label={label}>
      {chips}
    </Box>
  )
}
