import { CreatureUpgrades } from '../../components/creature/CreatureUpgrades/CreatureUpgrades'
import { renderScreen } from '../../providers/material/runtime.mjs'

import type { CreatureUpgradesProps } from '../../components/creature/CreatureUpgrades/CreatureUpgrades.types'

export function showCreatureUpgrades(
  host: Element,
  props: CreatureUpgradesProps,
): void {
  renderScreen(host, <CreatureUpgrades {...props} />)
}
