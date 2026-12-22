import { afterEach, expect, it, vi } from 'vitest'
import { signalElement, signalWindow } from './browser-signal-fixtures.mjs'
import {
  sampleMapState,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'
import { closeGame, openGame } from './mobile-game-fixtures.mjs'

let environment

afterEach(() => closeGame(environment))

it('pauses map drawing and deferred viewport resets when the tab is hidden again', async () => {
  const visibility = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
  const { env, root: application, scene } = await openGame()
  environment = env
  setElementSize(application, 390, 844)
  setElementSize(scene, 390, 620, 48, 0)
  const context = scene.getContext('2d')
  sendState(sampleMapState, environment)
  environment.runFrame(1000)
  expect(context.drawImage).toHaveBeenCalled()

  signalWindow('focus')
  const scrollTargets = [document.documentElement, document.body, application]
  for (const element of scrollTargets) {
    element.scrollTop = 45
    element.scrollLeft = 28
  }
  context.drawImage.mockClear()
  visibility.mockReturnValue(true)
  signalElement(document, 'visibilitychange')
  vi.advanceTimersByTime(600)
  environment.runFrame(1600)
  expect(context.drawImage).not.toHaveBeenCalled()
  expect(
    scrollTargets.map((element) => [element.scrollTop, element.scrollLeft]),
  ).toEqual(scrollTargets.map(() => [45, 28]))

  visibility.mockReturnValue(false)
  signalElement(document, 'visibilitychange')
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
