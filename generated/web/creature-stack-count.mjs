export function creatureStackCount(mode, count, upgradeCount) {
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
