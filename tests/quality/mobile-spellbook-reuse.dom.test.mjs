import { screen } from 'storybook/test'
import { afterEach, expect, it } from 'vitest'
import { sendState } from './mobile-fixtures.mjs'
import { closeGame, openGame } from './mobile-game-fixtures.mjs'
import { bookState } from './spellbook-fixtures.mjs'

let environment

afterEach(() => closeGame(environment))

it('reuses the acknowledged spell through the mobile spellbook', async () => {
  const { env, player } = await openGame()

  environment = env

  const command = environment.runtime._vcmiMobileCommand
  const battle = { mode: 'battle', round: 2, heroId: 7, heroMana: 20 }

  sendState(battle, environment)
  sendState(bookState(), environment)
  command.mockClear()
  await player.press(/^Choose target/u)

  expect(command).toHaveBeenCalledExactlyOnceWith(49, 15, 0, 0, 0, 0)

  sendState({ ...battle, spellTargeting: true }, environment)
  sendState({ ...battle, heroMana: 15 }, environment)

  sendState(bookState({}, { mana: 15 }), environment)

  const reuse = screen
    .getAllByRole('button', { name: /^Magic <Arrow>/u })
    .find((button) => !button.hasAttribute('aria-pressed'))

  expect(reuse.disabled).toBe(false)
  expect(reuse.textContent).toContain('Magic <Arrow>')

  command.mockClear()
  await player.user.click(reuse)

  expect(command).toHaveBeenCalledExactlyOnceWith(49, 15, 0, 0, 0, 0)
})
