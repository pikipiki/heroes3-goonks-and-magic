import { Box } from '../../../ui/components.mjs'
import type { ReactNode } from 'react'
import type { CreaturePortraitProps } from './CreaturePortrait.types'

const PORTRAIT_SIZE = 96

export function CreaturePortrait({
  creatureId,
  label,
}: CreaturePortraitProps): ReactNode {
  if (creatureId === undefined) {
    return null
  }

  return (
    <Box
      component="canvas"
      className="unit-portrait"
      width={PORTRAIT_SIZE}
      height={PORTRAIT_SIZE}
      data-creature-portrait={creatureId}
      role="img"
      aria-label={label}
    />
  )
}
