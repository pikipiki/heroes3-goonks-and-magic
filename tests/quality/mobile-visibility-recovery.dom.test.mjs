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
  const scrollTargets = [document.documentElement, document.body, application]
  for (const element of scrollTargets) {
    element.scrollTop = 45
    element.scrollLeft = 28
  }
  context.drawImage.mockClear()
  visibility.mockReturnValue(true)
  document.dispatchEvent(new Event('visibilitychange'))
  vi.advanceTimersByTime(600)
  environment.runFrame(1600)
  expect(context.drawImage).not.toHaveBeenCalled()
  expect(
    scrollTargets.map((element) => [element.scrollTop, element.scrollLeft]),
  ).toEqual(scrollTargets.map(() => [45, 28]))

  visibility.mockReturnValue(false)
  document.dispatchEvent(new Event('visibilitychange'))
  environment.runFrame(1620)
  environment.runFrame(1640)
  expect(context.drawImage).toHaveBeenCalled()
  expect(
    scrollTargets.map((element) => [element.scrollTop, element.scrollLeft]),
  ).toEqual(scrollTargets.map(() => [0, 0]))

  for (const element of scrollTargets) {
    element.scrollTop = 12
    element.scrollLeft = 9
  }
  vi.advanceTimersByTime(60)
  expect(
    scrollTargets.map((element) => [element.scrollTop, element.scrollLeft]),
  ).toEqual(scrollTargets.map(() => [0, 0]))
})
