export function recruitmentFamilies(state) {
  if (state.fortFamilies?.length) return state.fortFamilies
  const fortRows = state.fortRows || []
  const recruits = state.recruits || []
  return fortRows.map(({ level, count }) => {
    const variants = recruits
      .filter((unit) => unit.level === level)
      .map((unit, rank) => ({ ...unit, rank, built: true }))
    return {
      level,
      count,
      variants: variants.length
        ? variants
        : fortRows.filter((unit) => unit.level === level).slice(0, 1),
    }
  })
}
export function recruitMaximum(unit, resources = []) {
  if (!unit?.built) return 0
  let count = Math.max(0, Math.floor(unit.count || 0))
  for (const [index, cost] of (unit.cost || []).entries())
    if (cost > 0)
      count = Math.min(count, Math.floor((resources[index] || 0) / cost))
  return count
}
export const findUnit = (families, unitId) =>
  families
    .flatMap((family) => family.variants)
    .find((unit) => unit.id === unitId)
export function missingBuildingOf(
  { buildings = [] },
  { built, requiredBuildingId },
) {
  return built
    ? undefined
    : buildings.find((building) => building.id === requiredBuildingId)?.id
}
export function preferredUnit(families) {
  const family =
    families.find(({ variants }) => variants.some((unit) => unit.built)) ||
    families[0]
  return (
    family?.variants.filter((unit) => unit.built).at(-1) || family?.variants[0]
  )
}
