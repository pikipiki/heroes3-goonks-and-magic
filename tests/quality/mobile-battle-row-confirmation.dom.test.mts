import { afterEach, expect, it, vi } from 'vitest'
import { setBattleOneClick } from '../../web/battle-preferences.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mts'
import {
  openBattleSurface,
  tapBattleCell,
} from './mobile-battle-surface-fixtures.mjs'
import { closeGame, openGame } from './mobile-game-fixtures.mjs'

let environment: Awaited<ReturnType<typeof openGame>>['env']

afterEach(() => closeGame(environment))

it('requires a second tap on the same row before moving a troop', async () => {
  const { env, root } = await openGame({
    prepare() {
      localeSession.language = 'en'
      setBattleOneClick(false)
    },
  })

  environment = env

  const near = { hex: 56, x: 256, y: 238, reachable: true, actionLabel: 'Move' }
  const far = { ...near, hex: 90, y: 322 }
  const battle = buildRichBattleState({ battleCells: [near, far] })
  const surface = openBattleSurface(environment, root, 'landscape', battle)

  surface.setPointerCapture = vi.fn()

  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    environment.runtime

  tapBattleCell(environment, surface, near)
  tapBattleCell(environment, surface, far)

  expect(command).not.toHaveBeenCalled()
  expect(pointer.mock.calls).toEqual([
    [near.x, near.y, 0],
    [far.x, far.y, 0],
  ])

  tapBattleCell(environment, surface, far)

  expect(command).toHaveBeenCalledExactlyOnceWith(14, 4, far.hex, 0, 0, 0)
})
