import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  battlePlayer,
  mobileScene,
  mobileShell,
  tapAt,
} from './battle-player-fixtures.mts'
import { readyStrategicSurface } from './mobile-battle-surface-fixtures.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mts'

let environment: ReturnType<typeof installMobileEnv>

afterEach(() => {
  installScreenComponents().dispose()
  environment?.restore()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('snaps an overview tap on a creature to its native hex before confirming movement', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  await import('../../web/mobile.mjs')

  const app = mobileShell()
  const scene = mobileScene()
  const bounds = { width: 400, height: 278, top: 60, left: 0 }

  setElementSize(app, bounds.width, 860)
  setElementSize(scene, bounds.width, 420, 341, 0)

  const pikeman = {
    stackId: 1,
    id: 1,
    name: 'Pikeman',
    count: 10,
    x: 220,
    y: 240,
  }
  const destination = {
    x: 388,
    y: 238,
    hex: 59,
    reachable: true,
    actionLabel: 'Move',
  }

  sendState(
    {
      mode: 'battle',
      round: 1,
      turn: true,
      canAct: true,
      activeStack: 1,
      activeUnit: pikeman,
      battleUnits: [pikeman],
      battleCells: [destination],
    },
    environment,
  )

  const overview = readyStrategicSurface(
    app,
    bounds.width,
    bounds.height,
    bounds.top,
    bounds.left,
  )

  vi.advanceTimersByTime(450)
  environment.runFrame(500)
  environment.runFrame(520)

  expect(app.dataset.battleLayout).toBe('dual')
  expect(overview.isConnected).toBe(true)

  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    environment.runtime

  pointer.mockClear()
  command.mockClear()
  await tapAt(overview, bounds.left + 110, bounds.top + 105)

  expect(pointer).toHaveBeenCalledExactlyOnceWith(pikeman.x, pikeman.y, 0)
  expect(command).not.toHaveBeenCalled()

  await tapAt(overview, bounds.left + 194, bounds.top + 119)

  expect(pointer).toHaveBeenLastCalledWith(destination.x, destination.y, 0)
  expect(command).not.toHaveBeenCalled()

  await battlePlayer().user.click(battlePlayer().action())

  expect(command).toHaveBeenCalledExactlyOnceWith(
    14,
    4,
    destination.hex,
    0,
    0,
    0,
  )
})
