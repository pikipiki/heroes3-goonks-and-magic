import { attackSides, isSamePlace, nearestSide } from './battle-aim-sides.mjs'
import type { AttackSide, BattleAim } from './battle-aim.types.mjs'
import type { BattlePoint, BattleState, BattleUnit } from './battle-state.mjs'

const KINDS: Readonly<Record<string, BattleAim['kind']>> = {
  Attack: 'strike',
  Shoot: 'shot',
}

export function chosenSide(duel: BattleAim): AttackSide | undefined {
  return duel.sides[duel.rank]
}

export function isSameDuel(
  first: BattleAim | undefined,
  second: BattleAim,
): boolean {
  const isSameActor = first?.actor.stackId === second.actor.stackId

  return isSameActor && first?.target.stackId === second.target.stackId
}

export function enemyNear(
  { battleUnits }: BattleState,
  { x: across, y: down }: BattlePoint,
  reach: number,
): BattleUnit | undefined {
  return battleUnits?.find((unit) => {
    const distance = Math.hypot(unit.x - across, unit.y - down)

    return unit.enemy && distance < reach
  })
}

export function duelWith(
  state: BattleState,
  target: BattleUnit,
): BattleAim | undefined {
  const { battleUnits, battleCells, activeStack, spellTargeting } = state
  const actor = battleUnits?.find(({ stackId }) => stackId === activeStack)
  const cell = battleCells?.find((place) => isSamePlace(place, target))
  const kind = KINDS[cell?.actionLabel ?? '']

  if (spellTargeting || !kind) {
    return undefined
  }

  if (!actor || !cell) {
    return undefined
  }

  const sides = kind === 'strike' ? attackSides(state, actor, target) : []
  const isPossible = kind === 'shot' || sides.length > 0
  const rank = nearestSide(sides, actor)
  const targetHex = cell.hex

  return isPossible
    ? { kind, actor, target, targetHex, sides, rank }
    : undefined
}

export function keepSide(
  duel: BattleAim,
  before: BattleAim | undefined,
): BattleAim {
  const side = before && chosenSide(before)

  if (!side || !isSameDuel(before, duel)) {
    return duel
  }

  const rank = duel.sides.findIndex(({ place }) => {
    return isSamePlace(place, side.place)
  })

  return rank < 0 ? duel : { ...duel, rank }
}
