import type { BattlePanelVisibility } from './battle-panel-visibility.types.mts'

export function battlePanelVisibility(
  mode: string,
  pickingTarget: boolean,
): BattlePanelVisibility {
  const inBattle = mode === 'battle'
  const visible = inBattle && !pickingTarget

  return { inBattle, visible }
}
