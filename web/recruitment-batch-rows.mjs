function stockOf({ fortFamilies = [] }, level) {
  return fortFamilies.find((family) => family.level === level)?.count
}
export function recruitRows({ fortFamilies = [] }) {
  return fortFamilies.flatMap(({ level, count, variants }) => {
    const best = variants.filter((unit) => unit.built).at(-1)
    if (!best) {
      return []
    }
    const { id: unitId, key: creatureKey, name, icon } = best
    return [
      { level, count, unit: { id: unitId, key: creatureKey, name, icon } },
    ]
  })
}
export function recruitedRows(rows, hall) {
  return rows.map((asked) => {
    const count = stockOf(hall, asked.level) ?? asked.count
    return { ...asked, count, recruited: Math.max(0, asked.count - count) }
  })
}
export function hasStockChanged(rows, hall) {
  return rows.some(({ level, count }) => stockOf(hall, level) !== count)
}
export function stockSignature({ fortFamilies = [] }) {
  return JSON.stringify(fortFamilies.map(({ level, count }) => [level, count]))
}
