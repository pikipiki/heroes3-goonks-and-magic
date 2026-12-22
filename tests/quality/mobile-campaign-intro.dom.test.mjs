import { screen } from 'storybook/test'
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

it('gives the campaign introduction the native video frame before restoring the adventure map', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  const root = document.querySelector('#mobile-app')
  const scene = root.querySelector('#mobile-scene')
  const overview = () => screen.queryByLabelText(/de la carte|map overview/iu)
  const scenePaint = scene.getContext('2d').drawImage
  const engine = environment.runtime._vcmiMobileCommand
  setElementSize(root, 390, 844)
  setElementSize(scene, 390, 620, 48, 0)
  sendState(sampleMapState, environment)
  expect(scenePaint).toHaveBeenCalled()
  expect(overview()).toBeTruthy()

  scenePaint.mockClear()
  sendState(
    { mode: 'campaign-intro', rect: { x: 120, y: 80, w: 360, h: 240 } },
    environment,
  )
  const intro = root.querySelector('.campaign-setup')
  const video = intro.querySelector('.campaign-video')
  setElementSize(video, 300, 240)
  vi.advanceTimersByTime(450)
  environment.runFrame(500)

  expect(intro.hidden).toBe(false)
  expect(overview()).toBeNull()
  expect(scenePaint).not.toHaveBeenCalled()
  expect(video.getContext('2d').drawImage).toHaveBeenLastCalledWith(
    environment.canvas,
    120,
    80,
    360,
    240,
    0,
    20,
    300,
    200,
  )

  engine.mockClear()
  intro.querySelector('[data-campaign-continue]').click()
  expect(engine).toHaveBeenCalledExactlyOnceWith(68, 0, 0, 0, 0, 0)
  sendState(sampleMapState, environment)
  vi.advanceTimersByTime(450)
  environment.runFrame(960)
  expect(intro.isConnected).toBe(false)
  expect(root.querySelector('.campaign-setup')).toBeNull()
  expect(overview()).toBeTruthy()
  expect(scenePaint).toHaveBeenCalled()
})
