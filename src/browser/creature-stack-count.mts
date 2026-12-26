export function creatureStackCount(
  mode: string | undefined,
  count: number | undefined,
  upgradeCount: number,
): number | undefined {
  const isCreatureMode = mode === 'creature'
  const hasUpgradeChoices = upgradeCount !== 0

  if (!isCreatureMode || hasUpgradeChoices) {
    return undefined
  }

  if (count === undefined || !(count > 0)) {
    return undefined
  }

  return count
}
