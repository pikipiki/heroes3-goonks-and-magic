export function battlePanelVisibility(mode, pickingTarget) {
  const inBattle = mode === 'battle'
  const visible = inBattle && !pickingTarget
  return { inBattle, visible }
}
