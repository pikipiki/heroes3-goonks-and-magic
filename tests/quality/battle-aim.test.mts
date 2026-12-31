import { beforeEach, expect, it, vi } from 'vitest'

import { createBattleAim } from '../../generated/web/battle-aim.mjs'
import {
  attackSides,
  nearestSide,
} from '../../generated/web/battle-aim-sides.mjs'
import {
  aimedTroops,
  facesRight,
} from '../../generated/web/battle-aim-troops.mjs'
import { duelWith } from '../../generated/web/battle-duel.mjs'
import { sendPointer } from '../../generated/web/engine/engine-gate.mjs'
import { GOBLIN, PIKEMAN } from './relief/battle-fixtures.mts'

import type {
  AimedTroops,
  AttackSide,
  BattleAim,
  BattleAimTool,
} from '../../src/browser/battle-aim.types.mts'
import type {
  BattleCell,
  BattlePoint,
  BattleState,
  BattleUnit,
} from '../../src/browser/battle-state.mts'

vi.mock('../../generated/web/engine/engine-gate.mjs', () => ({
  sendPointer: vi.fn(),
}))

const ROW_LENGTH = 17
const ROWS = 11
const TARGET = 5 * ROW_LENGTH + 8
const ACTOR = 5 * ROW_LENGTH + 2

function placeOf(cell: number): BattlePoint {
  const line = Math.floor(cell / ROW_LENGTH)
  const shift = line % 2 === 0 ? 22 : 0
  const across = 58 + shift + (cell % ROW_LENGTH) * 44
  const down = 112 + line * 42

  return { x: across, y: down }
}

interface Field {
  readonly struck?: readonly number[]
  readonly closed?: readonly number[]
  readonly label?: string
  readonly siegeWall?: boolean
}

function fieldOf({
  struck = [TARGET],
  closed = [],
  label = 'Attack',
  siegeWall = false,
}: Field): readonly BattleCell[] {
  return Array.from({ length: ROW_LENGTH * ROWS }, (_unused, cell) => {
    const isStruck = struck.includes(cell)
    const reachable = !isStruck && !closed.includes(cell)
    const place = { ...placeOf(cell), hex: cell, siegeWall, reachable }

    return isStruck ? { ...place, actionLabel: label } : place
  })
}

function unitAt(
  stackId: number,
  occupied: readonly number[],
  enemy = false,
): BattleUnit {
  const [front = 0] = occupied

  const place = placeOf(front)

  return { ...place, stackId, occupied, enemy }
}

const KNIGHT = unitAt(1, [ACTOR])
const OGRE = unitAt(7, [TARGET], true)

function stateOf(
  field: Field = {},
  actor = KNIGHT,
  target = OGRE,
): BattleState {
  const battleUnits = [actor, target]
  const battleCells = fieldOf(field)
  const activeStack = actor.stackId ?? 0

  return { activeStack, battleUnits, battleCells }
}

function frontsOf(
  sides: readonly AttackSide[],
): readonly (number | undefined)[] {
  return sides.map(({ cells: [front] }) => front?.hex)
}

function aimOf(state: BattleState, target = OGRE): BattleAim {
  const duel: BattleAim | undefined = duelWith(state, target)

  if (!duel) {
    throw new Error('No duel here')
  }

  return duel
}

beforeEach(() => {
  vi.mocked(sendPointer).mockClear()
})

it('finds the six sides of a small enemy, turning around it', () => {
  const sides: readonly AttackSide[] = attackSides(stateOf(), KNIGHT, OGRE)
  const fronts = frontsOf(sides)

  expect(fronts).toHaveLength(6)
  expect(new Set(fronts)).toEqual(
    new Set([
      TARGET - 1,
      TARGET + 1,
      TARGET - ROW_LENGTH - 1,
      TARGET - ROW_LENGTH,
      TARGET + ROW_LENGTH - 1,
      TARGET + ROW_LENGTH,
    ]),
  )
})

it('finds the sides from an even line too', () => {
  const line = TARGET + ROW_LENGTH
  const target = unitAt(7, [line], true)
  const state = stateOf({ struck: [line] }, KNIGHT, target)
  const fronts = frontsOf(attackSides(state, KNIGHT, target))

  expect(fronts).toContain(line - ROW_LENGTH + 1)
  expect(fronts).toContain(line - ROW_LENGTH)
  expect(fronts).not.toContain(line - ROW_LENGTH - 1)
})

it.each([
  { tail: -1, left: TARGET - 1, right: TARGET + 2 },
  { tail: 1, left: TARGET - 2, right: TARGET + 1 },
])(
  'keeps room for the two cells of a large troop, tail $tail',
  ({ tail, left, right }) => {
    const actor = unitAt(1, [ACTOR, ACTOR + tail])
    const sides: readonly AttackSide[] = attackSides(
      stateOf({}, actor),
      actor,
      OGRE,
    )
    const fronts = frontsOf(sides)

    expect(fronts).toContain(left)
    expect(fronts).toContain(right)
    expect(fronts).toHaveLength(8)

    for (const { cells } of sides) {
      expect(cells).toHaveLength(2)
      expect(cells.map(({ hex: cell }) => cell)).not.toContain(TARGET)
    }
  },
)

it('leaves out the cells that nobody can reach', () => {
  const state = stateOf({ closed: [TARGET - 1, TARGET + 1] })

  expect(attackSides(state, KNIGHT, OGRE)).toHaveLength(4)
  expect(attackSides({}, KNIGHT, OGRE)).toEqual([])
})

it.each([
  { closed: [113, 95], expected: [96, 130] },
  { closed: [113, 95, 96, 130], expected: [111, 129] },
])(
  'avoids the moat unless no side is dry, closed $closed',
  ({ closed, expected }) => {
    const target = unitAt(7, [112], true)
    const field = { struck: [112], closed, siegeWall: true }
    const state = stateOf(field, KNIGHT, target)
    const fronts = frontsOf(attackSides(state, KNIGHT, target))

    expect(new Set(fronts)).toEqual(new Set(expected))
  },
)

it('starts from the nearest side', () => {
  const duel = aimOf(stateOf())

  expect(duel.kind).toBe('strike')
  expect(duel.sides[duel.rank]?.cells[0]?.hex).toBe(TARGET - 1)
  expect(nearestSide([], KNIGHT)).toBe(-1)
})

it('aims without a side when the troop shoots', () => {
  const duel = aimOf(stateOf({ label: 'Shoot' }))

  expect(duel.kind).toBe('shot')
  expect(duel.sides).toEqual([])
  expect(duel.targetHex).toBe(TARGET)
})

it('refuses what cannot be attacked', () => {
  const state = stateOf()
  const around = fieldOf({})
    .filter(({ reachable }) => reachable)
    .map(({ hex: cell }) => cell)

  expect(duelWith({ ...state, spellTargeting: true }, OGRE)).toBeUndefined()
  expect(duelWith({ ...state, activeStack: 99 }, OGRE)).toBeUndefined()
  expect(duelWith(state, KNIGHT)).toBeUndefined()
  expect(duelWith(stateOf({ label: 'Move' }), OGRE)).toBeUndefined()
  expect(duelWith(stateOf({ closed: around }), OGRE)).toBeUndefined()
})

it('stays out of the way of the usual field', () => {
  const tool: BattleAimTool = createBattleAim()

  expect(tool.choose(stateOf(), OGRE)).toBeUndefined()
  expect(tool.prepareStrike()).toBeUndefined()
  expect(sendPointer).not.toHaveBeenCalled()
})

it('aims first, then strikes from the chosen side', () => {
  const tool: BattleAimTool = createBattleAim()
  const state = stateOf()
  const place = placeOf(TARGET)

  tool.follow(state, null)

  expect(tool.source.read()).toBeUndefined()
  expect(tool.choose(state, place)).toEqual({ kind: 'aimed', point: place })

  const duel = tool.follow(state, place)

  expect(duel?.target.stackId).toBe(7)
  expect(tool.follow(state, place)).toBe(duel)
  expect(sendPointer).toHaveBeenCalledOnce()

  tool.step(1)
  tool.step(-1)
  tool.step(-1)
  tool.lead(placeOf(TARGET + 1))

  const guided = tool.source.read()

  expect(guided?.sides[guided.rank]?.place).toEqual(placeOf(TARGET + 1))
  expect(tool.choose(state, place)).toEqual({
    kind: 'ordered',
    order: 'action',
    point: place,
    hex: TARGET,
    moving: false,
  })
  expect(sendPointer).toHaveBeenLastCalledWith(
    { x: place.x + 44, y: place.y },
    0,
  )
})

it('keeps the chosen side while the battle goes on', () => {
  const tool: BattleAimTool = createBattleAim()
  const place = placeOf(TARGET)

  tool.follow(stateOf(), place)
  tool.lead(placeOf(TARGET + 1))
  tool.follow(stateOf({ closed: [TARGET - 1] }), place)

  const kept: BattleAim | undefined = tool.source.read()

  expect(kept?.sides[kept.rank]?.place).toEqual(placeOf(TARGET + 1))

  tool.follow(stateOf({ closed: [TARGET + 1] }), place)

  const next: BattleAim | undefined = tool.source.read()

  expect(next?.sides[next.rank]?.place).toEqual(placeOf(TARGET - 1))
})

it('chooses a side by touching its cell, and stops on any other', () => {
  const tool: BattleAimTool = createBattleAim()
  const state = stateOf()
  const place = placeOf(TARGET)

  tool.follow(state, place)

  expect(tool.choose(state, placeOf(TARGET + 1))).toEqual({
    kind: 'aimed',
    point: place,
  })
  expect(tool.choose(state, placeOf(3))).toEqual({
    kind: 'aimed',
    point: null,
  })

  tool.rest()

  expect(tool.source.read()).toBeUndefined()

  tool.step(1)
  tool.lead(place)

  expect(tool.source.read()).toBeUndefined()
})

it('leaves the other choices to the usual field', () => {
  const tool: BattleAimTool = createBattleAim()
  const moving = stateOf({ label: 'Move' })

  tool.follow(moving, null)

  expect(tool.choose(moving, placeOf(TARGET))).toBeUndefined()
  expect(tool.choose(moving, placeOf(3))).toBeUndefined()
})

it('shows the troop where it will strike from', () => {
  const mover = { ...PIKEMAN, name: '1' }
  const target = { ...GOBLIN, name: '7' }
  const troops = [mover, target]
  const duel = aimOf(stateOf())
  const shown: AimedTroops = aimedTroops(troops, duel, true)
  const [leaving, aimed, ghost] = shown.troops
  const place = duel.sides[duel.rank]?.place ?? KNIGHT

  expect(shown.kept).toEqual(['aimed', '7'])
  expect(leaving?.look?.opacity).toBeLessThan(0.5)
  expect(aimed?.look?.strength).toBe(1)
  expect(ghost?.foot.x).toBe(mover.foot.x + place.x - KNIGHT.x)
  expect(ghost?.look?.isTurned).toBe(false)

  const mirrored: AimedTroops = aimedTroops(troops, duel, false)

  expect(mirrored.troops.at(-1)?.look?.isTurned).toBe(true)
})

it('shows no second troop when the first one stays in its place', () => {
  const troops = [
    { ...PIKEMAN, name: '1' },
    { ...GOBLIN, name: '7' },
  ]
  const shot = aimOf(stateOf({ label: 'Shoot' }))

  expect(aimedTroops(troops, shot, true).troops).toHaveLength(2)
  expect(aimedTroops([], aimOf(stateOf()), true)).toEqual({
    troops: [],
    kept: ['1', '7'],
  })
})

it('knows which way the player faces', () => {
  expect(facesRight(stateOf())).toBe(true)
  expect(facesRight({})).toBeUndefined()
})
