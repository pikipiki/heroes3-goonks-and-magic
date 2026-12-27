import { HeroSheetVitals } from '../../components/hero/HeroSheetVitals/HeroSheetVitals'
import { renderScreen } from '../../ui/runtime.mjs'

import type { HeroSheetVitalsProps } from '../../components/hero/HeroSheetVitals/HeroSheetVitals.types'

export function showHeroSheetVitals(
  host: Element,
  props: HeroSheetVitalsProps,
): void {
  renderScreen(host, <HeroSheetVitals {...props} />)
}
