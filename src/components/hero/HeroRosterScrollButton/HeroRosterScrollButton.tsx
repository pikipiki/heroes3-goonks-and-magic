import { Button } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { HeroRosterScrollButtonProps } from './HeroRosterScrollButton.types'

const PREVIOUS_GLYPH = '‹'
const NEXT_GLYPH = '›'

export function HeroRosterScrollButton({
  label,
  direction,
  disabled,
}: HeroRosterScrollButtonProps): ReactNode {
  const glyph = direction === -1 ? PREVIOUS_GLYPH : NEXT_GLYPH

  return (
    <Button
      type="button"
      variant="outlined"
      data-mui-component="Button"
      className="hero-scroll"
      data-hero-scroll={direction}
      aria-label={label}
      disabled={disabled}
    >
      {glyph}
    </Button>
  )
}
