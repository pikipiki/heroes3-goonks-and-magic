import { BattleLastSpellLabel } from '../../components/battle/BattleLastSpellLabel/BattleLastSpellLabel'
import { HeroRosterScrollButton } from '../../components/hero/HeroRosterScrollButton/HeroRosterScrollButton'
import { renderScreen } from '../../providers/material/runtime.mjs'

import type { BattleLastSpellLabelProps } from '../../components/battle/BattleLastSpellLabel/BattleLastSpellLabel.types'
import type { HeroRosterScrollButtonProps } from '../../components/hero/HeroRosterScrollButton/HeroRosterScrollButton.types'

export function showBattleLastSpellLabel(
  host: Element,
  props: BattleLastSpellLabelProps,
): void {
  renderScreen(host, <BattleLastSpellLabel {...props} />)
}

export function showHeroRosterScrollButton(
  host: Element,
  props: HeroRosterScrollButtonProps,
): void {
  renderScreen(host, <HeroRosterScrollButton {...props} />)
}
