import { screen } from 'storybook/test'
import { afterEach, expect, it } from 'vitest'
import { sendState } from './mobile-fixtures.mjs'
import { closeGame, openGame } from './mobile-game-fixtures.mjs'
import { ARROW, frameOf } from './spellbook-fixtures.mts'

const CAST = 49
const CLOSE_ORDER = [0, 0, 0, 0, 0, 0]
const CAST_ORDER = [CAST, ARROW.id, 0, 0, 0, 0]
const BATTLE = { mode: 'battle', round: 2, heroId: 7, heroMana: 20 }

type OpenedGame = Awaited<ReturnType<typeof openGame>>

let environment: OpenedGame['env']

afterEach(() => closeGame(environment))

it('reuses the acknowledged spell, then closes the book', async () => {
  const { env: opened, player } = await openGame()
  const command = opened.runtime._vcmiMobileCommand

  environment = opened
  sendState(BATTLE, opened)
  sendState(frameOf(), opened)
  command.mockClear()
  await player.press(/^Choisir une cible/u)

  expect(command).toHaveBeenCalledExactlyOnceWith(...CAST_ORDER)

  sendState({ ...BATTLE, spellTargeting: true }, opened)
  sendState({ ...BATTLE, heroMana: 15 }, opened)
  sendState(frameOf({ mana: 15 }), opened)
  command.mockClear()
  await player.user.click(screen.getByTitle(ARROW.name))

  expect(command).toHaveBeenCalledExactlyOnceWith(...CAST_ORDER)

  sendState({ mode: 'battle', round: 3, heroId: 7, heroMana: 10 }, opened)
  sendState(frameOf({ mana: 10 }), opened)
  command.mockClear()
  await screen.findByRole('heading', { name: /10 \/ 40 mana/u })
  await player.press('Fermer')

  expect(command).toHaveBeenCalledExactlyOnceWith(...CLOSE_ORDER)
})
