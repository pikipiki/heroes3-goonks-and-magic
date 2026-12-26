import { Typography } from '../../../ui/components.mjs'

import type { ReactNode } from 'react'
import type { CommanderTreeIntroductionProps } from './CommanderTreeIntroduction.types'

export function CommanderTreeIntroduction({
  introduction,
}: CommanderTreeIntroductionProps): ReactNode {
  return (
    <Typography component="p" className="tree-intro">
      {introduction}
    </Typography>
  )
}
