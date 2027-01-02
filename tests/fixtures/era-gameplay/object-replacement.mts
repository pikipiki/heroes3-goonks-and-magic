import { integer, ObjectBridgeError } from './object-bridge-error.mts'
import type {
  MapAdapter,
  ReplacementContext,
  ReplacementCount,
  ReplacementPlan,
  ReplacementRule,
} from './object-replacement.types.mts'

const LAST_ROLL = 99
const OBJECT_PROPERTY = 3

export function validateReplacementPlans(
  plans: readonly ReplacementPlan[],
): true {
  const identifiers = new Set<string>()
  for (const plan of plans) {
    if (identifiers.has(plan.id)) {
      throw new ObjectBridgeError(
        'COLLIDING_REPLACER_IDS',
        'Original ERM scripts share global parameter/function IDs; resolve with verified precedence before execution',
        { id: plan.id },
      )
    }
    identifiers.add(plan.id)
  }
  return true
}

function applyRule<Cursor>(
  adapter: MapAdapter<Cursor>,
  plan: ReplacementPlan,
  rule: ReplacementRule,
  counts: ReplacementCount,
): void {
  const count = integer(adapter.countType(rule.sourceType), 'object count')
  adapter.resetSearch()
  for (let index = 0; index < count; index++) {
    const cursor = adapter.findNextType(rule.sourceType)
    const roll = integer(
      adapter.randomInt(0, LAST_ROLL),
      'random roll',
      0,
      LAST_ROLL,
    )
    counts.draws++
    if (roll >= rule.percentage) {
      continue
    }
    const current = adapter.getObject(cursor)
    if (!current || current.type !== rule.sourceType) {
      continue
    }
    if (current.subtype !== rule.sourceSubtype) {
      continue
    }
    const position = {
      ...current.position,
      x: current.position.x + rule.xOffset,
    }
    if (position.x < 0 || position.x >= adapter.width) {
      continue
    }
    const flag = `CB_${plan.id}_Set_Flag_${position.x}_${position.y}_${position.z}`
    adapter.replaceObject(cursor, {
      type: plan.targetType,
      subtype: plan.targetSubtype,
      position,
      poN: OBJECT_PROPERTY,
      flag,
    })
    adapter.setSearchPosition(position)
    counts.replaced++
  }
}

export function executeReplacementPlan<Cursor>(
  plans: readonly ReplacementPlan[],
  adapter: MapAdapter<Cursor>,
  { day, firstPlayer, randomMap, enabled }: ReplacementContext = {},
): ReplacementCount {
  const counts = { replaced: 0, draws: 0 }
  const firstTurn = day === 1 && firstPlayer
  if (!firstTurn || !enabled) {
    return counts
  }
  validateReplacementPlans(plans)
  for (const plan of plans) {
    if (!plan.enabled) {
      continue
    }
    if (plan.conditions.randomMap === false && randomMap) {
      continue
    }
    for (const rule of plan.rules) {
      if (rule.enabled) {
        applyRule(adapter, plan, rule, counts)
      }
    }
  }
  return counts
}
