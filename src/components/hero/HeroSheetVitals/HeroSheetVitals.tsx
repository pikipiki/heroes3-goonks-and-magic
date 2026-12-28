import { Box } from '../../../components/material/components.mjs'

import type { ReactElement } from 'react'
import type {
  HeroSheetVitalView,
  HeroSheetVitalsProps,
} from './HeroSheetVitals.types'

const HERO_ICON_SIZE = 48

function HeroSheetVital(view: HeroSheetVitalView): ReactElement {
  const iconIndex = view.iconIndex

  return (
    <span>
      {iconIndex !== undefined ? (
        <Box
          component="canvas"
          className="hero-icon"
          width={HERO_ICON_SIZE}
          height={HERO_ICON_SIZE}
          data-hero-icon={iconIndex}
          aria-hidden
        />
      ) : null}
      {view.text}
    </span>
  )
}

export function HeroSheetVitals({
  mana,
  experience,
}: HeroSheetVitalsProps): ReactElement {
  return (
    <>
      <HeroSheetVital {...mana} />
      {experience !== undefined ? <HeroSheetVital {...experience} /> : null}
    </>
  )
}
