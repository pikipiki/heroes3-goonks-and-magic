import type { BattleState, BattleUnit } from './battle-state.mjs'
import type {
  BattleWound,
  BattleWounds,
  KnownStack,
  ShownWound,
} from './battle-wounds.types.mjs'

export const WOUND_TIME = 1700

function stackOf({
  x: across,
  y: down,
  count = 0,
  currentHealth = 0,
  maximumHealth = 0,
}: BattleUnit): KnownStack {
  const isAlive = count > 0
  const health = isAlive ? (count - 1) * maximumHealth + currentHealth : 0
  const place = { x: across, y: down }

  return { place, count, healthEach: maximumHealth, health }
}

function woundOf(
  stackId: number,
  before: KnownStack,
  after: KnownStack | undefined,
  since: number,
): readonly BattleWound[] {
  const { place, count, healthEach, health } = after ?? {
    ...before,
    count: 0,
    health: 0,
  }
  const lost = Math.max(0, before.count - count)
  const isSameBody = healthEach === before.healthEach
  const damage = isSameBody ? Math.max(0, before.health - health) : 0
  const isWounded = lost > 0 || damage > 0

  return isWounded ? [{ stackId, place, lost, damage, since }] : []
}

export function createBattleWounds(): BattleWounds {
  let known: ReadonlyMap<number, KnownStack> = new Map()
  let shown: readonly BattleWound[] = []

  function forget(): void {
    known = new Map()
    shown = []
  }

  function follow(
    { battleUnits = [] }: BattleState,
    moment: number,
  ): readonly ShownWound[] {
    const stacks = new Map<number, KnownStack>()

    for (const unit of battleUnits) {
      if (unit.stackId !== undefined) {
        stacks.set(unit.stackId, stackOf(unit))
      }
    }

    const fresh = [...known].flatMap(([stackId, before]) => {
      return woundOf(stackId, before, stacks.get(stackId), moment)
    })

    known = stacks
    shown = [...shown, ...fresh].filter(({ since }) => {
      return moment - since < WOUND_TIME
    })

    return shown.map((wound) => {
      const share = (moment - wound.since) / WOUND_TIME

      return { ...wound, share }
    })
  }

  return { forget, follow }
}
