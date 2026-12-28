import { Box } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { HeroIconProps } from './HeroIcon.types'

const ICON_SIZE = 48

export function HeroIcon({ icon, label }: HeroIconProps): ReactNode {
  if (icon === undefined) {
    return null
  }

  return (
    <Box
      component="canvas"
      width={ICON_SIZE}
      height={ICON_SIZE}
      data-guild-icon={icon}
      role="img"
      aria-label={label}
    />
  )
}
