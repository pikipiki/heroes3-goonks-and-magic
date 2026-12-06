import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import { openBattleSurface } from './mobile-battle-surface-fixtures.mjs'
import {
  installMobileEnv,
  sampleMapState,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let environment
let app
let scene

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  vi.stubGlobal('devicePixelRatio', undefined)
  await import('../../web/mobile.mjs')
  app = document.querySelector('#mobile-app')
  scene = app.querySelector('#mobile-scene')
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('paints at CSS size and follows a window resize without a reported pixel ratio', () => {
  setElementSize(app, 390, 844)
  setElementSize(scene, 390, 620, 48, 0)
  sendState(sampleMapState, environment)
  expect(scene.width).toBe(390)
  expect(scene.height).toBe(620)
  expect(scene.getContext('2d').drawImage).toHaveBeenCalled()

  setElementSize(app, 844, 390)
  setElementSize(scene, 620, 300, 48, 0)
  window.dispatchEvent(new Event('resize'))
  environment.runFrame(300)
  vi.advanceTimersByTime(200)
  environment.runFrame(500)
  expect(scene.width).toBe(620)
  expect(scene.height).toBe(300)
  expect(scene.getContext('2d').setTransform).toHaveBeenLastCalledWith(
    1,
    0,
    0,
    1,
    0,
    0,
  )
})

it('keeps painting at CSS size when switching to the portrait battle projection', () => {
  sendState({ mode: 'map', turn: true }, environment)
  openBattleSurface(environment, app, 'portrait', buildRichBattleState())
  const width = scene.clientWidth
  const height = scene.clientHeight
  const view = app.querySelector('[data-ui="battle-view"]')
  view.click()
  environment.runFrame(560)
  vi.advanceTimersByTime(200)
  environment.runFrame(760)
  expect(app.dataset.verticalBattle).toBe('true')
  expect(scene.width).toBe(width)
  expect(scene.height).toBe(height)
  expect(scene.getContext('2d').setTransform).toHaveBeenLastCalledWith(
    1,
    0,
    0,
    1,
    0,
    0,
  )
})
