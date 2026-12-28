import { HeroCampaignEffects } from '../../components/hero/HeroCampaignEffects/HeroCampaignEffects'
import { renderScreen } from '../../providers/material/runtime.mjs'

import type { HeroCampaignEffectsProps } from '../../components/hero/HeroCampaignEffects/HeroCampaignEffects.types'

export function showHeroCampaignEffects(
  host: Element,
  props: HeroCampaignEffectsProps,
): void {
  renderScreen(host, <HeroCampaignEffects {...props} />)
}
