const ROW_LENGTH = 17
const SAME_PLACE = 16
const MOAT = [11, 28, 44, 61, 77, 111, 129, 146, 164, 181]
const SLANTED = { across: 22, away: 42 }
const NEXT_CELL = 44
const STRAIGHT_AWAY = 47
const UPPER_LEFT = {
  row: -1,
  column: 0,
  hover: { x: -SLANTED.across, y: -SLANTED.away },
}
const UPPER_RIGHT = {
  row: -1,
  column: 1,
  hover: { x: SLANTED.across, y: -SLANTED.away },
}
const RIGHT = {
  row: 0,
  column: 1,
  hover: { x: NEXT_CELL, y: 0 },
}
const LOWER_RIGHT = {
  row: 1,
  column: 1,
  hover: { x: SLANTED.across, y: SLANTED.away },
}
const LOWER_LEFT = {
  row: 1,
  column: 0,
  hover: { x: -SLANTED.across, y: SLANTED.away },
}
const LEFT = {
  row: 0,
  column: -1,
  hover: { x: -NEXT_CELL, y: 0 },
}
const LEFT_SIDES = [UPPER_LEFT, LOWER_LEFT, LEFT]
const RIGHT_SIDES = [UPPER_RIGHT, RIGHT, LOWER_RIGHT]
const ABOVE = { x: 0, y: -STRAIGHT_AWAY }
const BELOW = { x: 0, y: STRAIGHT_AWAY }
export function isSamePlace(first, second) {
  return Math.hypot(first.x - second.x, first.y - second.y) < SAME_PLACE
}
function neighbourOf(cell, direction) {
  const { row: shift, column } = direction
  const line = Math.floor(cell / ROW_LENGTH)
  const isShifted = shift !== 0 && line % 2 === 1
  const across = (cell % ROW_LENGTH) + column - Number(isShifted)
  return (line + shift) * ROW_LENGTH + across
}
function hoverFrom(origin, shift) {
  const across = origin.x + shift.x
  const away = origin.y + shift.y
  return { x: across, y: away }
}
function sideFrom(target, from, shift, { cells, tail }) {
  const front = cells.get(from)
  const back = cells.get(from + tail)
  const isOpen = front?.reachable === true
  if (!isOpen || !back) {
    return []
  }
  const stood = tail === 0 ? [front] : [front, back]
  const place = { x: front.x, y: front.y }
  const hover = hoverFrom(target, shift)
  return [{ targetHex: target.hex, cells: stood, place, hover }]
}
function sidesOf(target, reach) {
  const { tail } = reach
  const cell = target.hex
  const fromLeft = tail > 0 ? -tail : 0
  const fromRight = tail < 0 ? -tail : 0
  const onLeft = LEFT_SIDES.flatMap((direction) => {
    const from = neighbourOf(cell, direction) + fromLeft
    return sideFrom(target, from, direction.hover, reach)
  })
  const onRight = RIGHT_SIDES.flatMap((direction) => {
    const from = neighbourOf(cell, direction) + fromRight
    return sideFrom(target, from, direction.hover, reach)
  })
  if (tail === 0) {
    return [...onLeft, ...onRight]
  }
  const [upper, lower] =
    tail < 0 ? [UPPER_RIGHT, LOWER_RIGHT] : [UPPER_LEFT, LOWER_LEFT]
  const above = sideFrom(target, neighbourOf(cell, upper), ABOVE, reach)
  const below = sideFrom(target, neighbourOf(cell, lower), BELOW, reach)
  return [...onLeft, ...onRight, ...above, ...below]
}
function tailOf(actor, front) {
  const other = actor.occupied?.find((cell) => cell !== front?.hex)
  const here = front?.hex ?? 0
  return other === undefined ? 0 : other - here
}
function middleOf(points) {
  const [first = { x: 0, y: 0 }] = points
  const last = points.at(-1) ?? first
  const across = (first.x + last.x) / 2
  const away = (first.y + last.y) / 2
  return { x: across, y: away }
}
function withoutMoat(sides, cells, actor) {
  if (!cells.some(({ siegeWall }) => siegeWall)) {
    return sides
  }
  const dryOnes = sides.filter(({ cells: stood, place }) => {
    const isWet = stood.some(({ hex: cell }) => MOAT.includes(cell))
    return !isWet || isSamePlace(place, actor)
  })
  return dryOnes.length > 0 ? dryOnes : sides
}
function angleOf({ cells }, centre) {
  const place = middleOf(cells)
  return Math.atan2(place.y - centre.y, place.x - centre.x)
}
export function attackSides(state, actor, target) {
  const { battleCells = [] } = state
  const cells = new Map(battleCells.map((cell) => [cell.hex, cell]))
  const front = battleCells.find((cell) => isSamePlace(cell, actor))
  const reach = { cells, tail: tailOf(actor, front) }
  const struck = battleCells.filter(({ hex: cell, actionLabel }) => {
    return actionLabel === 'Attack' && target.occupied?.includes(cell)
  })
  const found = struck.flatMap((cell) => sidesOf(cell, reach))
  const distinct = found.filter(({ place }, index) => {
    return found.findIndex((other) => isSamePlace(other.place, place)) === index
  })
  const centre = middleOf(struck)
  const sides = [...withoutMoat(distinct, battleCells, actor)]
  return sides.sort((first, second) => {
    return angleOf(first, centre) - angleOf(second, centre)
  })
}
export function nearestSide(sides, { x: across, y: away }) {
  const distances = sides.map(({ place }) => {
    return Math.hypot(place.x - across, place.y - away)
  })
  return distances.indexOf(Math.min(...distances))
}
