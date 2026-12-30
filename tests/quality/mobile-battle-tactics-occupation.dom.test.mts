import { afterEach, expect, it, vi } from 'vitest'
import { buildRichBattleState } from './mobile-battle-fixtures.mts'
import {
  openBattleSurface,
  tapBattleCell,
} from './mobile-battle-surface-fixtures.mts'
import { sendState } from './mobile-fixtures.mts'
import { closeGame, openGame } from './mobile-game-fixtures.mts'

const battle = buildRichBattleState()
const actor = battle.activeUnit
const destination = { hex: 56, x: 256, y: 238, reachable: true }
let environment: Awaited<ReturnType<typeof openGame>>['env']

afterEach(() => closeGame(environment))

it('holds tactical placement when a native update occupies the previewed cell', async () => {
  const { env, root, player } = await openGame()

  environment = env

  const tactics = {
    ...battle,
    round: 0,
    tacticsMode: true,
    canEndTactics: true,
    battleCells: [destination],
  }
  const surface = openBattleSurface(environment, root, 'landscape', tactics)

  surface.setPointerCapture = vi.fn()

  const pointer = environment.runtime._vcmiMobilePointer
  const PLACE = '✓ Placer'

  tapBattleCell(environment, surface, destination)

  expect(player.button(PLACE).disabled).toBe(false)
  expect(pointer).toHaveBeenCalledExactlyOnceWith(
    destination.x,
    destination.y,
    0,
  )

  const ally = { ...actor, stackId: 9, x: destination.x, y: destination.y }

  sendState({ ...tactics, battleUnits: [actor, ally] }, environment)
  await player.press(PLACE)

  expect(pointer).toHaveBeenCalledTimes(1)

  sendState(tactics, environment)
  await player.press(PLACE)

  expect(pointer.mock.calls).toEqual([
    [destination.x, destination.y, 0],
    [destination.x, destination.y, 1],
  ])
})
