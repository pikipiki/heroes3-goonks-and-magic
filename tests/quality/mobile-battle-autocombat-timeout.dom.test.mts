import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mts'
import { openBattleSurface } from './mobile-battle-surface-fixtures.mjs'
import { sendState } from './mobile-fixtures.mjs'
import { closeGame, openGame } from './mobile-game-fixtures.mts'

let environment: Awaited<ReturnType<typeof openGame>>['env']

afterEach(() => closeGame(environment))

it('restores the autocombat button after the engine fails to acknowledge it', async () => {
  const { env, root, player } = await openGame({
    prepare: () => (localeSession.language = 'en'),
  })

  environment = env

  const ready = buildRichBattleState({ autoCombat: false, canAutoCombat: true })

  openBattleSurface(environment, root, 'landscape', ready)

  const AUTO = /auto ?combat/iu
  const auto = player.button(AUTO)
  const command = environment.runtime._vcmiMobileCommand

  await player.press(AUTO)

  expect(auto.getAttribute('aria-busy')).toBe('true')
  expect(auto.disabled).toBe(true)
  expect(command).toHaveBeenCalledExactlyOnceWith(44, 1, 0, 0, 0, 0)

  sendState({ ...ready, canAutoCombat: false }, environment)
  vi.advanceTimersByTime(8_250)

  expect(auto.getAttribute('aria-busy')).toBe('false')
  expect(
    screen.getByText('Autocombat did not respond. Try again.'),
  ).not.toBeNull()
  expect(command).toHaveBeenCalledOnce()

  sendState(ready, environment)

  expect(auto.disabled).toBe(false)
  expect(auto.getAttribute('aria-pressed')).toBe('false')

  await player.press(AUTO)
  sendState({ ...ready, autoCombat: true }, environment)

  expect(auto.getAttribute('aria-busy')).toBe('false')
  expect(auto.getAttribute('aria-pressed')).toBe('true')
  expect(command.mock.calls).toEqual([
    [44, 1, 0, 0, 0, 0],
    [44, 1, 0, 0, 0, 0],
  ])
})
