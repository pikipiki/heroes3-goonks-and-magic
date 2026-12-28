import { screen } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'
import { mobileShell } from './battle-player-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'

const launch = 22
const menu = { mode: 'menu', sessionState: 0, windowToken: 1 }
const saves = {
  mode: 'load',
  sessionState: 3,
  windowToken: 2,
  lobbyReady: true,
  selectedIndex: 0,
  selectedMap: 'Arrogance',
  maps: [{ index: 0, name: 'Arrogance', file: 'SAVES/Before the siege' }],
}
let environment
let intervals

beforeAll(async () => {
  environment = installMobileEnv({ language: 'en' })
  intervals = vi.spyOn(window, 'setInterval')
  localeSession.language = 'en'
  await import('../../web/mobile.mjs')
})

afterAll(() => {
  installScreenComponents().dispose()
  for (const result of intervals.mock.results) {
    if (result.type === 'return') window.clearInterval(result.value)
  }
  intervals.mockRestore()
  environment.restore()
  document.body.replaceChildren()
})

it('gives the saved games back when the chosen one cannot be loaded', async () => {
  const player = playerControls(mobileShell())
  const command = environment.runtime._vcmiMobileCommand

  const launches = () => command.mock.calls.filter(([code]) => code === launch)

  sendState(menu, environment)
  sendState(saves, environment)
  await player.press('Load game')

  expect(launches()).toHaveLength(1)

  sendState({ ...menu, sessionState: 3, windowToken: 3 }, environment)

  expect(screen.getByRole('progressbar').isConnected).toBe(true)

  sendState({ ...menu, sessionState: 3 }, environment)

  expect(screen.queryByRole('progressbar')).toBeNull()
  expect(screen.getByText(/could not start.*back at the menu/u)).toBeTruthy()

  sendState({ ...saves, windowToken: 4 }, environment)

  expect(player.button('Load game').disabled).toBe(false)

  await player.press('Load game')

  expect(launches()).toHaveLength(2)

  sendState({ mode: 'map', turn: true, sessionState: 6 }, environment)

  expect(screen.getByLabelText('Touch game scene').isConnected).toBe(true)
})
