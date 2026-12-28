import { Box } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { CommanderMasteryRowProps } from './CommanderMasteryRow.types'

export function CommanderMasteryRow({
  skillId,
  name,
  icon,
  rank,
  action,
}: CommanderMasteryRowProps): ReactNode {
  return (
    <Box className="tree-mastery-row" data-tree-skill={skillId}>
      {icon}
      <span className="tree-rank-copy">
        <span>{name}</span>
        {rank}
      </span>
      {action}
    </Box>
  )
}
