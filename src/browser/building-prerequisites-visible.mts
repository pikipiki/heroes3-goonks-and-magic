const MINIMUM_VISIBLE_COUNT = 0

export function buildingPrerequisitesVisible(
  count: number | undefined,
): boolean {
  if (count === undefined) {
    return false
  }

  const hasPrerequisites = count > MINIMUM_VISIBLE_COUNT

  return hasPrerequisites
}
