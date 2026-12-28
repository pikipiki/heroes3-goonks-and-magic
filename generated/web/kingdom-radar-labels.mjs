const MINIMUM_KINGDOM_RADAR_HEIGHT = 140
export function kingdomRadarLabel(label, aliases) {
  const hasOwnAlias = Object.prototype.hasOwnProperty.call(aliases, label)
  const aliasValue = hasOwnAlias ? aliases[label] : undefined
  const resolvedLabel = aliasValue || label
  return resolvedLabel
}
export function kingdomRadarHeight(height) {
  return Math.max(MINIMUM_KINGDOM_RADAR_HEIGHT, height)
}
