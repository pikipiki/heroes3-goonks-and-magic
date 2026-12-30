import { screen } from 'storybook/test'
import { afterEach, expect, it } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { sendLateEvent } from './browser-signal-fixtures.mts'
import { sendState } from './mobile-fixtures.mjs'
import { closeGame, openGame } from './mobile-game-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mts'

const CONFIRM = '✓ Confirm'
let environment: Awaited<ReturnType<typeof openGame>>['env']

afterEach(() => closeGame(environment))

it('confirms the battle result once and returns to the map after the native receipt', async () => {
  const { env, root, navigation, player } = await openGame({
    prepare: () => (localeSession.language = 'en'),
  })

  environment = env

  const command = environment.runtime._vcmiMobileCommand

  const result: () => HTMLElement | null = () =>
    screen.queryByRole('heading', { name: 'Victory' })

  const confirm = () => player.button(/Confirm|Sending|Waiting/u)

  const snapshot = {
    mode: 'dialog',
    dialogKind: 'battle-result',
    battleResult: { won: true, description: '', sides: [] },
  }

  expect(result()).toBeNull()

  sendState(snapshot, environment)

  expect(result()).not.toBeNull()
  expect(playerControls(navigation).findButton(/OK|Accept/u)).toBeNull()

  await player.press(CONFIRM)

  expect(confirm().getAttribute('aria-busy')).toBe('true')

  sendState(snapshot, environment)
  await player.press(CONFIRM)

  expect(confirm().disabled).toBe(true)
  expect(command).toHaveBeenCalledExactlyOnceWith(1, 0, 0, 0, 0, 0)

  const formerButton = confirm()

  sendState({ mode: 'map', turn: true }, environment)

  expect(result()).toBeNull()
  expect(formerButton.isConnected).toBe(false)
  expect(root.dataset.mode).toBe('map')

  sendLateEvent(formerButton, 'click')
  sendState(snapshot, environment)

  expect(confirm()).not.toBe(formerButton)
  expect(confirm().disabled).toBe(false)
  expect(command).toHaveBeenCalledOnce()
})
