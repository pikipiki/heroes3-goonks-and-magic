import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { readyStrategicSurface } from './mobile-battle-surface-fixtures.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let environment

afterEach(() => {
  installScreenComponents().dispose()
  environment?.restore()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

function tapOverview(canvas, point, bounds) {
  for (const type of ['pointerdown', 'pointerup']) {
    const pointer = new MouseEvent(type, {
      bubbles: true,
      clientX: bounds.left + point.x,
      clientY: bounds.top + point.y,
    })
    Object.defineProperty(pointer, 'pointerId', { value: 1 })
    canvas.dispatchEvent(pointer)
  }
}

it('snaps an overview tap on a creature to its native hex before confirming movement', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  await import('../../web/mobile.mjs')
  const app = document.querySelector('#mobile-app')
  const scene = app.querySelector('#mobile-scene')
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
  tapOverview(overview, { x: 110, y: 105 }, bounds)
  expect(pointer).toHaveBeenCalledExactlyOnceWith(pikeman.x, pikeman.y, 0)
  expect(command).not.toHaveBeenCalled()

  tapOverview(overview, { x: 194, y: 119 }, bounds)
  expect(pointer).toHaveBeenLastCalledWith(destination.x, destination.y, 0)
  expect(command).not.toHaveBeenCalled()
  app.querySelector('[data-ui="battle-action"]').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(
    14,
    4,
    destination.hex,
    0,
    0,
    0,
  )
})
