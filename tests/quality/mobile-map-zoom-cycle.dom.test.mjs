import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sampleMapState,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let environment

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment?.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('alternates between normal and wider map framing without ordering hero movement', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  await import('../../web/mobile.mjs')
  const root = document.querySelector('#mobile-app')
  const scene = root.querySelector('#mobile-scene')
  const overview = root.querySelector('[data-ui="overview"]')
  const context = scene.getContext('2d')
  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    environment.runtime
  setElementSize(root, 844, 390)
  setElementSize(scene, 600, 324, 56, 0)

  sendState(sampleMapState, environment)
  command.mockClear()
  pointer.mockClear()
  const mapFrame = () =>
    context.drawImage.mock.calls
      .findLast(([source]) => source === environment.canvas)
      .slice(1)
  const normal = mapFrame()
  expect(overview.getAttribute('aria-label')).toBe('Vue large')
  overview.click()
  environment.runFrame(64)
  const wide = mapFrame()
  expect(wide).not.toEqual(normal)
  expect(overview.getAttribute('aria-label')).toBe('Vue normale')
  overview.click()
  environment.runFrame(80)
  expect(mapFrame()).toEqual(normal)
  expect(overview.getAttribute('aria-label')).toBe('Vue large')
  expect(command).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()
})
