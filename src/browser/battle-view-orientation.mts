export function activePortraitBattle(
  inBattle: boolean,
  width: number,
  height: number,
  portraitVertical: boolean,
): boolean {
  const isBattlePortrait = inBattle && portraitVertical
  const isTallLayout = height > width

  return isBattlePortrait && isTallLayout
}

export function orientedBattleView(
  width: number,
  height: number,
  preference: 'whole' | 'close',
): 'whole' | 'close' {
  const isPortrait = height > width

  if (isPortrait) {
    return 'whole'
  }

  return preference
}
