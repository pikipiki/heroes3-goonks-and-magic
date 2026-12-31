import { afterEach, expect, it, vi } from 'vitest'

import type * as Aims from '../../src/browser/battle-aim.mts'
import type * as Taps from '../../src/browser/battle-second-tap.mts'

const { battleAim } = await vi.importActual<typeof Aims>(
  '../../generated/web/battle-aim.mjs',
)
const { createSecondTap } = await vi.importActual<typeof Taps>(
  '../../generated/web/battle-second-tap.mjs',
)
const FINGER = { x: 150, y: 180 }
const NEARBY = { x: 156, y: 176 }
const AWAY = { x: 260, y: 180 }
const ENEMY = { stackId: 7, x: 300, y: 322, occupied: [7], enemy: true }
const STATE = {
  activeStack: 1,
  battleUnits: [{ stackId: 1, x: 100, y: 322, occupied: [1] }, ENEMY],
  battleCells: [{ x: 300, y: 322, hex: 7, actionLabel: 'Shoot' }],
}

function sendNothing(): void {
  return undefined
}

afterEach(() => {
  battleAim.rest()
  vi.restoreAllMocks()
})

it('keeps the second tap on the target while the camera moves', () => {
  vi.stubGlobal('Module', { _vcmiMobilePointer: sendNothing })

  const clock = vi.spyOn(performance, 'now').mockReturnValue(100)
  const secondTap = createSecondTap()

  expect(secondTap(FINGER)).toBeUndefined()

  battleAim.follow(STATE, { x: ENEMY.x, y: ENEMY.y })
  clock.mockReturnValue(700)

  expect(secondTap(NEARBY)).toMatchObject({ stackId: 7 })
  expect(secondTap(AWAY)).toBeUndefined()

  clock.mockReturnValue(4000)

  expect(secondTap(AWAY)).toBeUndefined()
})

it('leaves the repeated taps alone when nothing is aimed', () => {
  const secondTap = createSecondTap()

  secondTap(FINGER)

  expect(secondTap(FINGER)).toBeUndefined()
})
