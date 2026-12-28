import type {
  BattleTargetPoint,
  BattleTargetSide,
} from './battle-target-input.types.mjs'

const ALLIES_SIDE: BattleTargetSide = 'allies'
const FIELD_SEPARATOR = ','

export function resolveBattleTargetSide(
  tactics: boolean,
  requestedSide: BattleTargetSide,
): BattleTargetSide {
  if (tactics) {
    return ALLIES_SIDE
  }

  return requestedSide
}

export function parseBattleTargetValue(
  value: string,
): BattleTargetPoint | null {
  if (value === '') {
    return null
  }

  const fields = value.split(FIELD_SEPARATOR)
  const horizontalField = fields[0]
  const verticalField = fields[1]
  const horizontalValue = Number(horizontalField)
  const hasVerticalField = verticalField !== undefined
  const verticalValue = hasVerticalField ? Number(verticalField) : undefined
  const targetPoint: BattleTargetPoint = {
    x: horizontalValue,
    y: verticalValue,
  }

  return targetPoint
}
