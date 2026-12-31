import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { battleAim } from '../../generated/web/battle-aim.mjs'
import { chooseBattlePoint } from '../../generated/web/battle-point-choice.mjs'
import { battlePresses } from '../../generated/web/battle-presses.mjs'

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

beforeEach(() => {
  battleAim.follow(STATE, null)
})

afterEach(() => {
  battleAim.rest()
})

function choose(point: object, tactics = false): unknown {
  return chooseBattlePoint({
    state: STATE,
    capabilities: { move: true, tactics },
    point,
    previous: null,
    vertical: true,
    oneClick: true,
  })
}

it('aims before it strikes, even with the one tap setting', () => {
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
