import { screen } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { battlePlayer } from './battle-player-fixtures.mts'
import { buildRichBattleState } from './mobile-battle-fixtures.mts'
import {
  openBattleSurface,
  tapBattleCell,
} from './mobile-battle-surface-fixtures.mjs'
import { closeGame, openGame } from './mobile-game-fixtures.mts'

const destination = { hex: 56, x: 256, y: 238, reachable: true }
const wall = {
  hex: 30,
  x: 470,
  y: 180,
  siegeTarget: true,
  actionLabel: 'Attack',
}

const confirmed: (entry: unknown[]) => boolean = ([, , action]) => action === 1

let environment: Awaited<ReturnType<typeof openGame>>['env']
let game: Awaited<ReturnType<typeof openGame>>

beforeAll(async () => {
  game = await openGame()
  environment = game.env
})

afterAll(() => closeGame(environment))

it('starts the fight without playing a prepared placement', async () => {
  const { root, player } = game
  const tactics = buildRichBattleState({
    round: 0,
    tacticsMode: true,
    canEndTactics: true,
    battleCells: [destination],
  })
  const surface = openBattleSurface(environment, root, 'landscape', tactics)

  surface.setPointerCapture = vi.fn()
  tapBattleCell(environment, surface, destination)

  expect(player.button('✓ Placer').disabled).toBe(false)

  await player.press('⚔ Combattre')

  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    environment.runtime

  expect(command).toHaveBeenCalledOnce()
  expect(pointer.mock.calls.filter(confirmed)).toEqual([])
})

it('leaves a chosen wall section without firing at it', async () => {
  const { root } = game
  const siege = buildRichBattleState()
  const catapult = { ...siege.activeUnit, key: 'core:catapult' }

  openBattleSurface(environment, root, 'landscape', {
    ...siege,
    activeUnit: catapult,
    battleCells: [wall],
  })

  const player = battlePlayer()

  await player.pressMore('Cibles')

  expect(player.targetConfirmation().textContent).toContain('Wall section 1')

  await player.press(/^(?:Back|Retour)$/u)

  expect(screen.queryByText(/Wall section 1/u)).toBeNull()

  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    environment.runtime

  expect(command).not.toHaveBeenCalled()
  expect(pointer.mock.calls.filter(confirmed)).toEqual([])
})
