import { afterAll, beforeAll, expect, it } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mts'
import { openBattleSurface } from './mobile-battle-surface-fixtures.mjs'
import { closeGame, openGame } from './mobile-game-fixtures.mjs'
import {
  controlPointerCapture,
  touchGestures,
} from './mobile-user-fixtures.mjs'

let environment: Awaited<ReturnType<typeof openGame>>['env']
let app: HTMLElement
let player: Awaited<ReturnType<typeof openGame>>['player']

beforeAll(async () => {
  const game = await openGame({
    prepare: () => (localeSession.language = 'en'),
  })

  environment = game.env
  app = game.root
  player = game.player
  controlPointerCapture(game.scene, true)
})

afterAll(() => closeGame(environment))

it.each<'landscape' | 'portrait'>(['landscape', 'portrait'])(
  'ignores the still first finger of a pair on the %s battlefield',
  async (orientation) => {
    const battle = buildRichBattleState()
    const surface = openBattleSurface(environment, app, orientation, battle)
    const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
      environment.runtime

    const orders = (): unknown[] => [
      ...pointer.mock.calls,
      ...command.mock.calls,
    ]

    const gestures = touchGestures(player.user, surface)

    await gestures.pressPair()
    await gestures.liftSecondFinger(330, 180)
    await gestures.release(210, 180)

    expect(orders()).toEqual([])

    await gestures.press(210, 180)
    await gestures.release(210, 180)

    expect(orders()).toHaveLength(1)
  },
)
