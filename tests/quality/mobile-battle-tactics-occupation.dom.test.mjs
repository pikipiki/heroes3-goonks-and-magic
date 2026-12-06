import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import {
  openBattleSurface,
  tapBattleCell,
} from './mobile-battle-surface-fixtures.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

const battle = buildRichBattleState()
const actor = battle.activeUnit
const destination = { hex: 56, x: 256, y: 238, reachable: true }
let environment

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment?.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('holds tactical placement when a native update occupies the previewed cell', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  await import('../../web/mobile.mjs')
  const root = document.querySelector('#mobile-app')
  const tactics = {
    ...battle,
    round: 0,
    tacticsMode: true,
    canEndTactics: true,
    battleCells: [destination],
  }
  const surface = openBattleSurface(environment, root, 'landscape', tactics)
  surface.setPointerCapture = vi.fn()
  const pointer = environment.runtime._vcmiMobilePointer
  const place = () => root.querySelector('[data-ui="target"]')
  tapBattleCell(environment, surface, destination)
  expect(place().disabled).toBe(false)
  expect(pointer).toHaveBeenCalledExactlyOnceWith(
    destination.x,
    destination.y,
    0,
  )

  const ally = { ...actor, stackId: 9, x: destination.x, y: destination.y }
  sendState({ ...tactics, battleUnits: [actor, ally] }, environment)
  place().click()
  expect(pointer).toHaveBeenCalledTimes(1)

  sendState(tactics, environment)
  place().click()
  expect(pointer.mock.calls).toEqual([
    [destination.x, destination.y, 0],
    [destination.x, destination.y, 1],
  ])
})
