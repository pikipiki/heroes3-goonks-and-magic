import { Typography } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { BattleLastSpellLabelProps } from './BattleLastSpellLabel.types'

export function BattleLastSpellLabel({
  label,
  spellName,
}: BattleLastSpellLabelProps): ReactNode {
  return (
    <Typography
      component="p"
      variant="body2"
      className="ui-battle-last-spell-label"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <span>{label} :</span> <span data-last-spell-name>{spellName}</span>
    </Typography>
  )
}
