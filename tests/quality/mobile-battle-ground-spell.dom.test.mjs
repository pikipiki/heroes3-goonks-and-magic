import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import {
  openBattleSurface,
  tapBattleCell,
} from './mobile-battle-surface-fixtures.mjs'
import { closeGame, openGame } from './mobile-game-fixtures.mjs'

let environment

afterEach(() => closeGame(environment))

it('casts a ground spell only at an empty hex authorized by the engine', async () => {
  const { env, root } = await openGame({
    prepare: () => (localeSession.language = 'en'),
  })
  environment = env
  const allowed = { hex: 56, x: 256, y: 238, spellTarget: true }
  const denied = { hex: 58, x: 344, y: 238, spellTarget: false }
  const waitingForIndex = { x: 432, y: 322, spellTarget: true }
  const waitingForPermission = { hex: 59, x: 388, y: 294 }
  const battle = buildRichBattleState({
    spellTargeting: true,
    selectedSpell: 'Fire Wall',
    battleCells: [allowed, denied, waitingForPermission, waitingForIndex],
  })
  const surface = openBattleSurface(environment, root, 'landscape', battle)
  surface.setPointerCapture = vi.fn()
  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    environment.runtime

  tapBattleCell(environment, surface, waitingForPermission)
  expect(command).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()
  expect(
    screen.queryByText('This spell cannot target that unit or hex.'),
  ).toBeNull()

  tapBattleCell(environment, surface, waitingForIndex)
  expect(command).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()

  tapBattleCell(environment, surface, denied)
  expect(
    screen.getByText('This spell cannot target that unit or hex.'),
  ).not.toBeNull()
  expect(command).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()

  tapBattleCell(environment, surface, allowed)
  expect(command).toHaveBeenCalledExactlyOnceWith(14, 3, allowed.hex, 0, 0, 0)
  expect(pointer).not.toHaveBeenCalled()
})
