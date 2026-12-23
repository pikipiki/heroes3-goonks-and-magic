import { screen } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { mobileActions } from './battle-player-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

let environment

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('keeps the scenario list empty until the lobby catalogue arrives', () => {
  sendState({ mode: 'lobby', lobbyReady: false }, environment)
  const map = screen.getByRole('combobox', { name: 'Carte' })
  const command = environment.runtime._vcmiMobileCommand
  command.mockClear()
  expect(map.options).toHaveLength(0)
  expect(map.disabled).toBe(true)
  expect(command).not.toHaveBeenCalled()

  const selectedMap = 'The King and Queen'
  sendState(
    {
      mode: 'lobby',
      lobbyReady: true,
      selectedMap,
      maps: [{ index: 0, name: selectedMap }],
    },
    environment,
  )
  expect(map.options).toHaveLength(1)
  expect(map.value).toBe('0')
  expect(map.selectedOptions[0].textContent).toBe(selectedMap)
  expect(map.disabled).toBe(false)
  expect(command).not.toHaveBeenCalled()
})

it('keeps recruitment controls unavailable until stock arrives from the engine', async () => {
  const command = environment.runtime._vcmiMobileCommand
  sendState({ mode: 'town', turn: true }, environment)
  sendState(
    { mode: 'recruit', turn: true, recruitUnit: { id: 2 } },
    environment,
  )
  command.mockClear()
  const player = playerControls(mobileActions())
  const buy = () => player.button('Recruit')
  const quantity = () => screen.getByLabelText('Quantité à recruter')
  expect(quantity().disabled).toBe(true)
  expect(buy().disabled).toBe(true)
  await player.user.click(buy())
  expect(command).not.toHaveBeenCalled()

  sendState(
    {
      mode: 'recruit',
      turn: true,
      recruitUnit: { id: 2, name: 'Archer', count: 4 },
      recruitAmount: 2,
      recruitMaximum: 4,
    },
    environment,
  )
  expect(quantity().disabled).toBe(false)
  expect(quantity().max).toBe('4')
  expect(buy().disabled).toBe(false)
  await player.user.click(buy())
  expect(command.mock.calls).toEqual([
    [31, 2, 0, 0, 0, 0],
    [32, 0, 0, 0, 0, 0],
  ])
})
