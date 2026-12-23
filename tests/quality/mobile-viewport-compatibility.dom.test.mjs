import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { signalWindow } from './browser-signal-fixtures.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import { openBattleSurface } from './mobile-battle-surface-fixtures.mjs'
import {
  sampleMapState,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'
import { closeGame, openGame } from './mobile-game-fixtures.mjs'

let environment
let app
let scene
let player

beforeAll(async () => {
  const game = await openGame({
    prepare() {
      localeSession.language = 'en'
      vi.stubGlobal('devicePixelRatio', undefined)
    },
  })
  environment = game.env
  app = game.root
  scene = game.scene
  player = game.player
})

afterAll(() => closeGame(environment))

it('paints at CSS size and follows a window resize without a reported pixel ratio', () => {
  setElementSize(app, 390, 844)
  setElementSize(scene, 390, 620, 48, 0)
  sendState(sampleMapState, environment)
  expect(scene.width).toBe(390)
  expect(scene.height).toBe(620)
  expect(scene.getContext('2d').drawImage).toHaveBeenCalled()

  setElementSize(app, 844, 390)
  setElementSize(scene, 620, 300, 48, 0)
  signalWindow('resize')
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

it('keeps painting at CSS size when switching to the portrait battle projection', async () => {
  sendState({ mode: 'map', turn: true }, environment)
  openBattleSurface(environment, app, 'portrait', buildRichBattleState())
  const width = scene.clientWidth
  const height = scene.clientHeight
  await player.press('Changer la vue du combat')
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
