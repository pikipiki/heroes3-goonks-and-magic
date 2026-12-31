import { attackSides, isSamePlace, nearestSide } from './battle-aim-sides.mjs'
const KINDS = {
  Attack: 'strike',
  Shoot: 'shot',
}
export function chosenSide(duel) {
  return duel.sides[duel.rank]
}
export function isSameDuel(first, second) {
  const isSameActor = first?.actor.stackId === second.actor.stackId
  return isSameActor && first?.target.stackId === second.target.stackId
}
export function enemyNear({ battleUnits }, { x: across, y: down }, reach) {
  return battleUnits?.find((unit) => {
    const distance = Math.hypot(unit.x - across, unit.y - down)
    return unit.enemy && distance < reach
  })
}
export function duelWith(state, target) {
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
export function keepSide(duel, before) {
  const side = before && chosenSide(before)
  if (!side || !isSameDuel(before, duel)) {
    return duel
  }
  const rank = duel.sides.findIndex(({ place }) => {
    return isSamePlace(place, side.place)
  })
  return rank < 0 ? duel : { ...duel, rank }
}
