import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { mobileShell } from './battle-player-fixtures.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mts'
import {
  openBattleSurface,
  tapBattleCell,
} from './mobile-battle-surface-fixtures.mjs'
import { installMobileEnv } from './mobile-fixtures.mjs'
import type { BrowserEnvironment } from './mobile-fixtures.mjs'

let environment: BrowserEnvironment | undefined

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment?.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('opens and releases the native battle inspection without issuing an attack', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  await import('../../web/mobile.mjs')

  const root = mobileShell()
  const battle = buildRichBattleState()
  const enemy = battle.battleUnits[1]
  const surface = openBattleSurface(environment, root, 'landscape', battle)

  surface.setPointerCapture = vi.fn()

  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    environment.runtime

  tapBattleCell(environment, surface, enemy, 600)

  expect(pointer).toHaveBeenCalledExactlyOnceWith(enemy.x, enemy.y, 2)

  vi.advanceTimersByTime(1699)

  expect(pointer).toHaveBeenCalledOnce()

  vi.advanceTimersByTime(250)

  expect(pointer.mock.calls).toEqual([
    [enemy.x, enemy.y, 2],
    [enemy.x, enemy.y, 3],
  ])

  pointer.mockClear()

  const ally = battle.battleUnits[0]

  tapBattleCell(environment, surface, enemy, 600)
  vi.advanceTimersByTime(400)
  tapBattleCell(environment, surface, ally, 600)

  const replaced = [
    [enemy.x, enemy.y, 2],
    [enemy.x, enemy.y, 3],
    [ally.x, ally.y, 2],
  ]

  expect(pointer.mock.calls).toEqual(replaced)

  vi.advanceTimersByTime(1699)

  expect(pointer.mock.calls).toEqual(replaced)

  vi.advanceTimersByTime(250)

  expect(pointer.mock.calls).toEqual([...replaced, [ally.x, ally.y, 3]])

  vi.advanceTimersByTime(3400)

  expect(pointer).toHaveBeenCalledTimes(4)
  expect(command).not.toHaveBeenCalled()
})
