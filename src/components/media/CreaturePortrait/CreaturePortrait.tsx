import { Box } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { CreaturePortraitProps } from './CreaturePortrait.types'

const PORTRAIT_SIZE = 96

export function CreaturePortrait({
  creatureId,
  creatureKey,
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
      data-creature-key={creatureKey}
      role="img"
      aria-label={label}
    />
  )
}
