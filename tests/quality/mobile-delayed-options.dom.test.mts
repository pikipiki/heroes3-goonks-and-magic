import { screen } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { mobileActions } from './battle-player-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mts'
import { installMobileEnv, sendState } from './mobile-fixtures.mts'

let environment: ReturnType<typeof installMobileEnv>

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

it('keeps the scenario list closed until the lobby catalogue arrives', async () => {
  const command = environment.runtime._vcmiMobileCommand

  sendState({ mode: 'lobby', lobbyReady: false }, environment)
  command.mockClear()

  const waiting = await screen.findByRole('button', {
    name: /Loading scenarios/u,
  })

  if (!(waiting instanceof HTMLButtonElement)) {
    throw new Error('Expected fixture element')
  }

  expect(waiting.disabled).toBe(true)

  const selectedMap = 'The King and Queen'
  const maps = [{ index: 0, name: selectedMap }]

  sendState({ mode: 'lobby', lobbyReady: true, selectedMap, maps }, environment)
  await vi.advanceTimersByTimeAsync(0)

  const browse = screen.getByRole('button', { name: /Browse maps/u })

  expect(browse.textContent).toContain(selectedMap)

  if (!(browse instanceof HTMLButtonElement)) {
    throw new Error('Expected fixture element')
  }

  expect(browse.disabled).toBe(false)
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

  const domFixtureElement1 = quantity()

  if (!(domFixtureElement1 instanceof HTMLInputElement)) {
    throw new Error('Expected fixture element')
  }

  expect(domFixtureElement1.disabled).toBe(true)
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

  const domFixtureElement2 = quantity()

  if (!(domFixtureElement2 instanceof HTMLInputElement)) {
    throw new Error('Expected fixture element')
  }

  expect(domFixtureElement2.disabled).toBe(false)

  const maximumQuantity = quantity()

  if (!(maximumQuantity instanceof HTMLInputElement)) {
    throw new Error('Expected the recruitment quantity input')
  }

  expect(maximumQuantity.max).toBe('4')
  expect(buy().disabled).toBe(false)

  await player.user.click(buy())

  expect(command.mock.calls).toEqual([
    [31, 2, 0, 0, 0, 0],
    [32, 0, 0, 0, 0, 0],
  ])
})
