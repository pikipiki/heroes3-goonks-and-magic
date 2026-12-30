import { afterEach, expect, it, vi } from 'vitest'
import {
  installMobileEnv,
  sampleMapState,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'
import { closeGame } from './mobile-game-fixtures.mjs'
import { gameScene, gameShell } from './mobile-user-fixtures.mts'

declare const window: Omit<Window & typeof globalThis, 'Module'> & {
  Module?: ReturnType<typeof installMobileEnv>['runtime']
}

let environment: ReturnType<typeof installMobileEnv>

afterEach(() => closeGame(environment))

it('waits for the native runtime and a drawable framebuffer before presenting the map', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()

  const { runtime, canvas } = environment

  delete window.Module
  canvas.width = 0
  await import('../../web/mobile.mjs')

  const app = gameShell()
  const scene = gameScene(app)

  setElementSize(app, 390, 844)
  setElementSize(scene, 390, 620, 48, 0)

  if (!(scene instanceof HTMLCanvasElement)) {
    throw new Error('Expected the mobile game canvas')
  }

  const context = scene.getContext('2d')

  if (context === null) {
    throw new Error('Expected the mobile drawing context')
  }

  vi.advanceTimersByTime(500)
  environment.runFrame(520)

  expect(context.drawImage).not.toHaveBeenCalled()
  expect(runtime._vcmiMobileEnable).not.toHaveBeenCalled()

  window.Module = runtime
  vi.advanceTimersByTime(250)

  expect(runtime._vcmiMobileEnable).toHaveBeenCalledWith(1)

  sendState(sampleMapState, environment)

  expect(context.drawImage).not.toHaveBeenCalled()

  canvas.width = 800
  environment.runFrame(800)
  environment.runFrame(820)

  expect(app.dataset.mode).toBe('map')

  const drawImageDouble = context.drawImage

  if (!vi.isMockFunction(drawImageDouble)) {
    throw new Error('Expected the mobile drawImage double')
  }

  expect(
    drawImageDouble.mock.calls.some(
      ([source]: readonly unknown[]) => source === canvas,
    ),
  ).toBe(true)

  vi.advanceTimersByTime(250)

  const activationCount = runtime._vcmiMobileEnable.mock.calls.length

  vi.advanceTimersByTime(1000)

  expect(runtime._vcmiMobileEnable).toHaveBeenCalledTimes(activationCount)
})
