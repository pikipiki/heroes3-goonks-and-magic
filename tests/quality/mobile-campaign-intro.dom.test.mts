import { required } from '../../src/browser/required-value.mts'
import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import {
  sampleMapState,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'
import { closeGame, openGame } from './mobile-game-fixtures.mjs'

let environment: Awaited<ReturnType<typeof openGame>>['env']

afterEach(() => closeGame(environment))

it('gives the campaign introduction the native video frame before restoring the adventure map', async () => {
  const { env, root, scene, player } = await openGame({
    prepare: () => (localeSession.language = 'en'),
  })

  environment = env

  const overview = () => screen.queryByLabelText(/de la carte|map overview/iu)

  if (!(scene instanceof HTMLCanvasElement)) {
    throw new Error('Expected fixture element')
  }

  const scenePaint = required(
    scene.getContext('2d'),
    'map drawing context',
  ).drawImage
  const engine = environment.runtime._vcmiMobileCommand

  setElementSize(root, 390, 844)
  setElementSize(scene, 390, 620, 48, 0)
  sendState(sampleMapState, environment)

  expect(scenePaint).toHaveBeenCalled()
  expect(overview()).toBeTruthy()

  if (!vi.isMockFunction(scenePaint)) {
    throw new Error('Missing canvas drawing mock')
  }

  scenePaint.mockClear()
  sendState(
    { mode: 'campaign-intro', rect: { x: 120, y: 80, w: 360, h: 240 } },
    environment,
  )

  const introduction = () => screen.queryByLabelText('Campaign introduction')

  const video = introduction()

  if (!(video instanceof HTMLCanvasElement)) {
    throw new Error('Expected fixture element')
  }

  setElementSize(video, 300, 240)
  vi.advanceTimersByTime(450)
  environment.runFrame(500)

  expect(overview()).toBeNull()
  expect(scenePaint).not.toHaveBeenCalled()

  const videoContext = video.getContext('2d')

  if (videoContext === null) {
    throw new Error('Missing campaign drawing context')
  }

  expect(videoContext.drawImage).toHaveBeenLastCalledWith(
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
  await player.press(/^Continue/u)

  expect(engine).toHaveBeenCalledExactlyOnceWith(68, 0, 0, 0, 0, 0)

  sendState(sampleMapState, environment)
  vi.advanceTimersByTime(450)
  environment.runFrame(960)

  expect(video.isConnected).toBe(false)
  expect(introduction()).toBeNull()
  expect(overview()).toBeTruthy()
  expect(scenePaint).toHaveBeenCalled()
})
