import { Typography } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { CommanderAbilityEffectProps } from './CommanderAbilityEffect.types'

export function CommanderAbilityEffect({
  effect,
}: CommanderAbilityEffectProps): ReactNode {
  return (
    <Typography component="p" variant="body2" className="tree-effect">
      {effect}
    </Typography>
  )
}
