import { Box } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { CommanderFactsListProps } from './CommanderFactsList.types'

export function CommanderFactsList({
  children,
}: CommanderFactsListProps): ReactNode {
  return (
    <Box
      component="dl"
      className="creature-stats commander-facts"
      data-ui-creature-stats
      data-compact="true"
    >
      {children}
    </Box>
  )
}
