import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { mobileShell } from './battle-player-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'
import { flushAsync, simulateClock } from './simulated-clock-fixture.mjs'

let environment
let player

beforeAll(async () => {
  simulateClock()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  player = playerControls(mobileShell())
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

const lobby = {
  mode: 'lobby',
  lobbyReady: true,
  lobbyHumanCount: 1,
  selectedIndex: 0,
  selectedMap: 'Starter Map',
  maps: [{ index: 0, name: 'Starter Map', width: 144 }],
}

async function receive(state) {
  sendState(state, environment)
  await vi.advanceTimersByTimeAsync(0)
}

async function click(control) {
  await player.user.click(control)
  await vi.advanceTimersByTimeAsync(0)
}

const start = () => player.button('Start adventure')

it('locks random map actions until native confirmation and recovers from timeout', async () => {
  await receive(lobby)

  const command = environment.runtime._vcmiMobileCommand

  const generate = () => player.button('Generate and start')

  expect(generate().disabled).toBe(false)
  expect(start().disabled).toBe(false)

  command.mockClear()

  await click(generate())

  expect(command).toHaveBeenCalledExactlyOnceWith(48, 2, 1, 144, 0, -1)
  expect(generate().disabled).toBe(true)
  expect(start().disabled).toBe(true)
  expect(generate().getAttribute('aria-busy')).toBe('true')

  await flushAsync(29999)

  expect(generate().disabled).toBe(true)

  await flushAsync(1)

  expect(generate().disabled).toBe(false)
  expect(start().disabled).toBe(false)
  expect(
    screen.getByText('Could not prepare the custom map. Try again.'),
  ).toBeTruthy()

  await click(generate())

  expect(command).toHaveBeenNthCalledWith(2, 48, 2, 1, 144, 0, -1)

  await receive({
    ...lobby,
    customMap: true,
    customMapOptions: { players: 2, humans: 1, size: 144, levels: 1 },
  })

  expect(command).toHaveBeenNthCalledWith(3, 22, 0, 0, 0, 0, 0)
  expect(generate().disabled).toBe(true)

  await flushAsync(89999)

  expect(generate().disabled).toBe(true)

  await flushAsync(1)

  expect(generate().disabled).toBe(false)
  expect(start().disabled).toBe(false)
  expect(
    screen.getByText('Starting took too long. You can retry.'),
  ).toBeTruthy()
  expect(command).toHaveBeenCalledTimes(3)
})

it('keeps the adventure locked until a WoG rule is acknowledged by the engine', async () => {
  const wogLobby = {
    ...lobby,
    wogOptionsEditable: true,
    wogOptions: [-1, -1, -1, -1, -1, -1],
  }

  await receive(wogLobby)

  const command = environment.runtime._vcmiMobileCommand

  const choice = (rule, value) =>
    within(
      screen.getByText(rule, { selector: 'legend' }).parentElement,
    ).getByLabelText(value)

  await player.press('Options WoG')

  const eightTiers = choice('Eighth creature families', 'On')
  const commander = choice('Commanders', 'Off')
  const form = eightTiers.closest('.wog-options')

  expect(start().disabled).toBe(false)

  command.mockClear()

  await click(eightTiers)

  expect(command).toHaveBeenCalledExactlyOnceWith(109, 5, 1, 0, 0, 0)
  expect(form.getAttribute('aria-busy')).toBe('true')
  expect(start().disabled).toBe(true)
  expect(commander.disabled).toBe(true)

  await click(commander)

  expect(command).toHaveBeenCalledOnce()

  await receive({ ...wogLobby, wogOptions: [-1, -1, -1, -1, -1, 1] })

  expect(form.getAttribute('aria-busy')).toBe('false')
  expect(eightTiers.checked).toBe(true)
  expect(start().disabled).toBe(false)
  expect(commander.disabled).toBe(false)
})
