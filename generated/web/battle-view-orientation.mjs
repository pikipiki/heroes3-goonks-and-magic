export function activePortraitBattle(
  inBattle,
  width,
  height,
  portraitVertical,
) {
  const isBattlePortrait = inBattle && portraitVertical
  const isTallLayout = height > width
  return isBattlePortrait && isTallLayout
}
export function orientedBattleView(width, height, preference) {
  const isPortrait = height > width
  if (isPortrait) {
    return 'whole'
  }
  return preference
}
