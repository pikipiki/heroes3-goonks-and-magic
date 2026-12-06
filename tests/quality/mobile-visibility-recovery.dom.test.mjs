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
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('pauses map drawing and deferred viewport resets when the tab is hidden again', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  const visibility = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
  await import('../../web/mobile.mjs')
  const application = document.querySelector('#mobile-app')
  const scene = application.querySelector('#mobile-scene')
  setElementSize(application, 390, 844)
  setElementSize(application.querySelector('.mobile-top'), 390, 48)
  setElementSize(scene, 390, 620, 48, 0)
  const context = scene.getContext('2d')
  sendState(sampleMapState, environment)
  environment.runFrame(1000)
  expect(context.drawImage).toHaveBeenCalled()

  window.dispatchEvent(new Event('focus'))
  application.scrollTop = 45
  context.drawImage.mockClear()
  visibility.mockReturnValue(true)
  document.dispatchEvent(new Event('visibilitychange'))
  vi.advanceTimersByTime(600)
  environment.runFrame(1600)
  expect(context.drawImage).not.toHaveBeenCalled()
  expect(application.scrollTop).toBe(45)

  visibility.mockReturnValue(false)
  document.dispatchEvent(new Event('visibilitychange'))
  environment.runFrame(1620)
  environment.runFrame(1640)
  expect(context.drawImage).toHaveBeenCalled()
  expect(application.scrollTop).toBe(0)
})
