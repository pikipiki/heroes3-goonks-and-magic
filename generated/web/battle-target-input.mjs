const ALLIES_SIDE = 'allies'
const FIELD_SEPARATOR = ','
export function resolveBattleTargetSide(tactics, requestedSide) {
  if (tactics) {
    return ALLIES_SIDE
  }
  return requestedSide
}
export function parseBattleTargetValue(value) {
  if (value === '') {
    return null
  }
  const fields = value.split(FIELD_SEPARATOR)
  const horizontalField = fields[0]
  const verticalField = fields[1]
  const horizontalValue = Number(horizontalField)
  const hasVerticalField = verticalField !== undefined
  const verticalValue = hasVerticalField ? Number(verticalField) : undefined
  const targetPoint = {
    x: horizontalValue,
    y: verticalValue,
  }
  return targetPoint
}
