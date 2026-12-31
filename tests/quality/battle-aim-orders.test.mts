import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { battleAim } from '../../generated/web/battle-aim.mjs'
import { chooseBattlePoint } from '../../generated/web/battle-point-choice.mjs'
import { setSpellOneClick } from '../../generated/web/battle-preferences.mjs'
import { battlePresses } from '../../generated/web/battle-presses.mjs'
import type * as Layouts from '../../src/browser/mobile-layout.mts'

const { battleHex } = await vi.importActual<typeof Layouts>(
  '../../generated/web/mobile-layout.mjs',
)

vi.mock('../../generated/web/engine/engine-gate.mjs', () => ({
  sendPointer: vi.fn(),
}))

const ENEMY_PLACE = { x: 300, y: 322 }
const ELSEWHERE = { x: 700, y: 490 }
const STATE = {
  mode: 'battle',
  activeStack: 1,
  battleUnits: [
    { stackId: 1, x: 100, y: 322, occupied: [1] },
    { ...ENEMY_PLACE, stackId: 7, occupied: [7], enemy: true },
  ],
  battleCells: [{ ...ENEMY_PLACE, hex: 7, actionLabel: 'Shoot' }],
}

function storageOf(values: Map<string, string>): object {
  function getItem(name: string): string | null {
    return values.get(name) ?? null
  }

  function setItem(name: string, value: string): void {
    values.set(name, value)
  }

  return { getItem, setItem }
}

beforeEach(() => {
  const saved = new Map<string, string>()

  vi.stubGlobal('localStorage', storageOf(saved))
  battleAim.follow(STATE, null)
})

afterEach(() => {
  battleAim.rest()
  vi.unstubAllGlobals()
})

function choose(point: object, tactics = false, oneClick = false): unknown {
  return chooseBattlePoint({
    state: STATE,
    capabilities: { move: true, tactics },
    point,
    previous: null,
    vertical: true,
    oneClick,
  })
}

it('strikes at the first tap with the one tap setting', () => {
  expect(choose(ENEMY_PLACE, false, true)).toMatchObject({
    kind: 'ordered',
    hex: 7,
  })
})

it('aims a wall first, then shoots at it', () => {
  const point = battleHex({ x: 500, y: 322 }) ?? ENEMY_PLACE
  const wall = { ...point, hex: 9, siegeTarget: 1, actionLabel: 'Attack' }
  const state = { ...STATE, battleCells: [...STATE.battleCells, wall] }
  const view = {
    state,
    capabilities: { move: true, tactics: false },
    point,
    previous: null,
    vertical: true,
    oneClick: false,
  }

  battleAim.follow(state, null)

  expect(chooseBattlePoint(view)).toMatchObject({
    kind: 'selected',
    moving: false,
  })
  expect(chooseBattlePoint({ ...view, previous: point })).toMatchObject({
    kind: 'ordered',
  })
  expect(chooseBattlePoint({ ...view, oneClick: true })).toMatchObject({
    kind: 'ordered',
  })
})

it('aims a spell first, then casts it, unless one tap is chosen', () => {
  const cells = [{ ...ENEMY_PLACE, hex: 7, spellTarget: true }]
  const state = { ...STATE, spellTargeting: true, battleCells: cells }
  const view = {
    state,
    capabilities: { move: true, tactics: false },
    point: ENEMY_PLACE,
    previous: null,
    vertical: true,
    oneClick: false,
  }

  battleAim.follow(state, null)

  expect(chooseBattlePoint(view)).toEqual({
    kind: 'aimed',
    point: ENEMY_PLACE,
    notice: 'Tap the target again to cast the spell.',
  })
  expect(chooseBattlePoint({ ...view, previous: ENEMY_PLACE })).toMatchObject({
    kind: 'ordered',
    order: 'spell',
  })

  setSpellOneClick(true)

  expect(chooseBattlePoint(view)).toMatchObject({ order: 'spell' })
})

it('aims before it strikes', () => {
  expect(choose(ENEMY_PLACE)).toEqual({ kind: 'aimed', point: ENEMY_PLACE })

  battleAim.follow(STATE, ENEMY_PLACE)

  expect(choose(ENEMY_PLACE)).toMatchObject({ kind: 'ordered', hex: 7 })
  expect(choose(ELSEWHERE)).toEqual({ kind: 'aimed', point: null })
})

it('does not aim while the troops take their places', () => {
  battleAim.follow(STATE, ENEMY_PLACE)

  expect(choose(ENEMY_PLACE, true)).not.toMatchObject({ kind: 'aimed' })
})

it('cancels only what is aimed', () => {
  const choosePoint = vi.fn()
  const cancel = battlePresses({ choosePoint, picker: {} })['battle-aim-cancel']

  cancel()

  expect(choosePoint).not.toHaveBeenCalled()

  battleAim.follow(STATE, ENEMY_PLACE)
  cancel()

  expect(choosePoint).toHaveBeenCalledWith({ x: 0, y: 0 })
})
