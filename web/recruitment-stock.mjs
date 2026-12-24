export function recruitmentFamilies({ fortFamilies, fortRows, recruits }) {
  if (fortFamilies?.length) return fortFamilies
  const rows = fortRows || []
  return rows.map(({ level, count }) => {
    const sameLevel = (unit) => unit.level === level
    const variants = (recruits || [])
      .filter(sameLevel)
      .map((unit, rank) => ({ ...unit, rank, built: true }))
    return {
      level,
      count,
      variants: variants.length ? variants : rows.filter(sameLevel).slice(0, 1),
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
