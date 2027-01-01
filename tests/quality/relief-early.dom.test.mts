import { afterEach, expect, it, vi } from 'vitest'

import { announceState } from '../../generated/web/engine/engine-state.mjs'
import { openReliefsBeforePlay } from '../../generated/web/relief-early.mjs'

const { openMap, openBattle } = vi.hoisted(() => ({
  openMap: vi.fn(() => true),
  openBattle: vi.fn(() => true),
}))

vi.mock('../../generated/web/shown-map-relief.mjs', () => ({
  mapRelief: { openEarly: openMap },
}))
vi.mock('../../generated/web/shown-battle-relief.mjs', () => ({
  battleRelief: { openBeforePlay: openBattle },
}))

afterEach(() => {
  vi.clearAllMocks()
})

it('prepares the map, then the battle, then the town before the game', () => {
  const warmTown = vi.fn()
  const stop = openReliefsBeforePlay(warmTown)

  openMap.mockReturnValueOnce(false)
  announceState(window, { mode: 'menu' })

  expect(openBattle).not.toHaveBeenCalled()

  openBattle.mockReturnValueOnce(false)
  announceState(window, { mode: 'lobby' })

  expect(openBattle).toHaveBeenCalledOnce()
  expect(warmTown).not.toHaveBeenCalled()

  announceState(window, { mode: 'loading' })
  stop()

  expect(warmTown).toHaveBeenCalledOnce()
})

it('prepares nothing once the game is on screen', () => {
  const stop = openReliefsBeforePlay(vi.fn())

  announceState(window, { mode: 'map' })
  announceState(window, null)
  stop()

  expect(openMap).not.toHaveBeenCalled()
})
