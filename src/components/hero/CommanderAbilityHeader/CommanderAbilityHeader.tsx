import { Chip } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { CommanderAbilityHeaderProps } from './CommanderAbilityHeader.types'

export function CommanderAbilityHeader({
  icon,
  title,
  status,
}: CommanderAbilityHeaderProps): ReactNode {
  return (
    <span className="tree-ability-heading">
      <span className="tree-combination">{icon}</span>
      <span className="tree-ability-title">{title}</span>
      <Chip size="small" variant="outlined" data-ui-chip label={status} />
    </span>
  )
}
