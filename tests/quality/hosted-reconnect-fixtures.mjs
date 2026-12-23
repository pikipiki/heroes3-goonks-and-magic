import { screen, waitFor } from 'storybook/test'
import { afterEach, beforeEach, expect, vi } from 'vitest'
import { followHostedMatch } from '../../web/hosted-reconnect.mjs'
import { FakeSocket, socketFiles, watchPage } from './hosted-link-fixtures.mjs'
import {
  createMockRuntime,
  defaultPool,
  dispatchEngineState,
  installDomStubs,
  jsonResponse,
  matchId,
  shortCode,
} from './hosted-turn-notifications-fixtures.mjs'
import { controlNetworkLimits } from './network-limit-fixture.mjs'

export const seat = { endpoint: defaultPool, matchId, token: shortCode }
export const playable = { matchId, playable: true, replacedCode: 4001 }
export const scene = {}

export const idle = () => dispatchEngineState({ sessionState: 0, mode: 'menu' })
export const inGame = (state = {}) =>
  dispatchEngineState({ sessionState: 6, onlineGame: true, ...state })
export const settle = () => vi.advanceTimersByTimeAsync(20)
export async function endPause(duration) {
  scene.limits.findLast((limit) => limit.duration === duration).expire()
  await settle()
}
export const dialog = () => screen.queryByRole('dialog')
export const button = (name) => screen.getByRole('button', { name })

export function follow({ explained = true, language = 'en' } = {}) {
  const { runtime } = createMockRuntime((...details) =>
    scene.joining(...details),
  )
  runtime.FS = socketFiles(scene.sockets)
  scene.followed = followHostedMatch(
    { runtime, seat, explained, language: () => language },
    scene.sockets[0],
  )
  return runtime
}

export function enterMatch(listeners) {
  scene.sockets.push(new FakeSocket())
  listeners.open(scene.sockets.length - 1)
  dispatchEngineState({ sessionState: 5 })
  inGame()
}

export function refuseEntry(listeners) {
  listeners.open(0)
  dispatchEngineState({ sessionState: 1 })
  listeners.close()
  idle()
}

async function answerRelay() {
  const { answers } = scene
  const answer = answers.length > 1 ? answers.shift() : answers[0]
  if (answer instanceof Error) throw answer
  return Number.isInteger(answer)
    ? jsonResponse({}, answer)
    : jsonResponse(answer)
}

export function prepareReconnection() {
  beforeEach(() => {
    vi.useFakeTimers()
    installDomStubs()
    Object.assign(scene, {
      limits: controlNetworkLimits(),
      page: watchPage(),
      sockets: [new FakeSocket()],
      answers: [playable],
      joining: enterMatch,
    })
    vi.stubGlobal('fetch', vi.fn(answerRelay))
    inGame()
  })
  afterEach(async () => {
    scene.followed?.stop()
    await vi.runAllTimersAsync()
    await waitFor(() =>
      expect(screen.queryAllByRole('dialog', { hidden: true })).toEqual([]),
    )
    delete window.goonkGameMenuState
    document.body.replaceChildren()
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })
}
