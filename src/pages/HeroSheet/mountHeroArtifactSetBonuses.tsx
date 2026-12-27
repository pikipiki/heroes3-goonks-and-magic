import { HeroArtifactSetBonuses } from '../../components/hero/HeroArtifactSetBonuses/HeroArtifactSetBonuses'
import { renderScreen } from '../../ui/runtime.mjs'

import type { HeroArtifactSetBonusesProps } from '../../components/hero/HeroArtifactSetBonuses/HeroArtifactSetBonuses.types'

export function showHeroArtifactSetBonuses(
  host: Element,
  props: HeroArtifactSetBonusesProps,
): void {
  renderScreen(host, <HeroArtifactSetBonuses {...props} />)
}
