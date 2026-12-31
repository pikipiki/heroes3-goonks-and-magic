import { BattleAimContainer } from '../../containers/battle/BattleAimContainer/BattleAimContainer'
import { renderScreen } from '../../providers/material/runtime.mjs'
import { BattleResultPage } from '../BattleResultPage/BattleResultPage'
import type { BattleAimServices } from '../../browser/battle-aim.types.mjs'
import type { BattleResultServices } from '../../browser/battle-result.mjs'

export function showBattleAim(
  host: Element,
  { source, step }: BattleAimServices,
): void {
  renderScreen(host, <BattleAimContainer source={source} step={step} />)
}

export function showBattleResult(
  host: Element,
  services: BattleResultServices,
): void {
  renderScreen(host, <BattleResultPage services={services} />)
}
