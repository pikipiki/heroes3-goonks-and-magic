import { within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { signalWindow } from './browser-signal-fixtures.mts'
import { buildRichBattleState } from './mobile-battle-fixtures.mts'
import { openBattleSurface } from './mobile-battle-surface-fixtures.mts'
import {
  sampleMapState,
  sendState,
  setElementSize,
} from './mobile-fixtures.mts'
import { closeGame, openGame } from './mobile-game-fixtures.mts'

import type { GameFixture } from './mobile-game-fixtures.mts'

let environment: GameFixture['env']
let app: GameFixture['root']
let scene: HTMLCanvasElement
let player: GameFixture['player']

beforeAll(async (): Promise<void> => {
  const game = await openGame({
    prepare() {
      localeSession.language = 'en'
      vi.stubGlobal('devicePixelRatio', undefined)
    },
  })

  environment = game.env
  app = game.root

  if (!(game.scene instanceof HTMLCanvasElement)) {
    throw new Error('Missing viewport canvas')
  }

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

  const sceneDrawing = scene.getContext('2d')

  if (sceneDrawing === null) {
    throw new Error('Missing viewport drawing context')
  }

  expect(sceneDrawing.drawImage).toHaveBeenCalled()

  for (let time = 100; time <= 700; time += 200) {
    vi.advanceTimersByTime(200)
    environment.runFrame(time)
  }

  setElementSize(app, 844, 390)
  setElementSize(scene, 620, 300, 48, 0)
  setElementSize(within(app).getByRole('banner'), 844, 64)
  signalWindow('resize')
  environment.runFrame(900)
  vi.advanceTimersByTime(200)
  environment.runFrame(1100)

  expect(app.style.getPropertyValue('--mobile-top-height')).toBe('64px')
  expect(scene.width).toBe(620)
  expect(scene.height).toBe(300)

  const landscapeDrawing = scene.getContext('2d')

  if (landscapeDrawing === null) {
    throw new Error('Missing viewport drawing context')
  }

  expect(landscapeDrawing.setTransform).toHaveBeenLastCalledWith(
    1,
    0,
    0,
    1,
    0,
    0,
  )
})

it('drops a held button press when the window is resized', async (): Promise<void> => {
  sendState(sampleMapState, environment)

  const button = within(within(app).getByRole('navigation'))
    .getAllByRole<HTMLButtonElement>('button')
    .find((control) => !control.disabled)
  const { _vcmiMobileCommand: command } = environment.runtime

  if (button === undefined) {
    throw new Error('Missing available action')
  }

  const hold: () => Promise<void> = () =>
    player.user.pointer({ keys: '[TouchA>]', target: button })

  const release: () => Promise<void> = () =>
    player.user.pointer({ keys: '[/TouchA]', target: button })

  command.mockClear()
  await hold()
  signalWindow('resize')
  await release()

  expect(command).not.toHaveBeenCalled()

  await hold()
  await release()

  expect(command).toHaveBeenCalledOnce()
})

it('keeps painting at CSS size when switching to the portrait battle projection', async (): Promise<void> => {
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

  setElementSize(scene, 410, 520, 48, 0)

  for (let time = 800; time <= 1400; time += 200) {
    vi.advanceTimersByTime(200)
    environment.runFrame(time)
  }

  expect(scene.width).toBe(410)
  expect(scene.height).toBe(520)

  const portraitDrawing = scene.getContext('2d')

  if (portraitDrawing === null) {
    throw new Error('Missing viewport drawing context')
  }

  expect(portraitDrawing.setTransform).toHaveBeenLastCalledWith(
    1,
    0,
    0,
    1,
    0,
    0,
  )
})
