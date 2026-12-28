import { Rating } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { CommanderSkillRankProps } from './CommanderSkillRank.types'

const MINIMUM_MAXIMUM = 1
const MAXIMUM_MAXIMUM = 10
const MINIMUM_VALUE = 0

export function CommanderSkillRank({
  value,
  maximum,
  label,
}: CommanderSkillRankProps): ReactNode {
  const boundedMaximum = Math.min(
    Math.max(maximum, MINIMUM_MAXIMUM),
    MAXIMUM_MAXIMUM,
  )
  const boundedValue = Math.min(Math.max(value, MINIMUM_VALUE), boundedMaximum)

  return (
    <Rating
      readOnly
      size="small"
      data-ui-rating
      icon={<span aria-hidden>◆</span>}
      emptyIcon={<span aria-hidden>◇</span>}
      value={boundedValue}
      max={boundedMaximum}
      aria-label={label}
    />
  )
}
