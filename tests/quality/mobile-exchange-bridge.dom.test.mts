import { required } from '../../src/browser/required-value.mts'
import {
  screen,
  uninstrumentedUserEvent as userEvent,
  within,
} from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sampleMapState,
  sendState,
} from './mobile-fixtures.mjs'

const heroes = sampleMapState.heroes.map((hero) => ({
  id: hero.index + 1,
  name: hero.name,
  owned: true,
  army: { needsLastStack: true, slots: [{ id: 1, name: 'Archer', count: 10 }] },
  slots: [],
}))
const exchange = { mode: 'hero-exchange', turn: true, heroExchange: { heroes } }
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

it('keeps the classic exchange until the engine allows the mobile view', async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  const command = environment.runtime._vcmiMobileCommand

  const panel = () => screen.queryByRole('region', { name: 'Hero exchange' })

  const mobileView = () => screen.queryByRole('button', { name: 'Mobile view' })

  sendState(
    { ...exchange, heroExchange: { heroes, classicOnly: true } },
    environment,
  )

  expect(panel()).toBeNull()
  expect(mobileView()).not.toBeNull()
  expect(screen.getByRole('button', { name: 'Close exchange' })).not.toBeNull()

  command.mockClear()

  await user.click(required(mobileView(), 'mobile view'))

  expect(panel()).toBeNull()

  sendState(exchange, environment)
  await user.click(required(mobileView(), 'mobile view'))

  const active = panel()

  expect(active).not.toBeNull()
  expect(mobileView()).toBeNull()
  expect(command).not.toHaveBeenCalled()

  if (active === null) {
    throw new Error('Missing active exchange panel')
  }

  await user.click(within(active).getByRole('button', { name: 'Close' }))

  expect(command).toHaveBeenCalledExactlyOnceWith(93, 0, 0, 0, 0, 0)

  sendState(sampleMapState, environment)

  expect(active.isConnected).toBe(false)
})

it('keeps a native garrison exchange on screen while the campaign is loading', async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  const command = environment.runtime._vcmiMobileCommand
  const garrison = {
    ...exchange,
    heroExchange: { heroes, troopsOnly: true, garrison: true },
  }

  sendState(garrison, environment)

  const panel = screen.getByRole('region', { name: 'Arrange army' })

  const close = () =>
    within(panel).getByRole('button', { name: 'Finish arranging army' })

  const domFixtureElement1 = close()

  if (!(domFixtureElement1 instanceof HTMLButtonElement)) {
    throw new Error('Expected fixture element')
  }

  expect(domFixtureElement1.disabled).toBe(false)

  command.mockClear()

  sendState({ ...sampleMapState, campaignPending: true }, environment)

  expect(panel.isConnected).toBe(true)

  const domFixtureElement2 = close()

  if (!(domFixtureElement2 instanceof HTMLButtonElement)) {
    throw new Error('Expected fixture element')
  }

  expect(domFixtureElement2.disabled).toBe(true)

  await user.click(close())

  expect(command).not.toHaveBeenCalled()

  sendState(garrison, environment)

  const domFixtureElement3 = close()

  if (!(domFixtureElement3 instanceof HTMLButtonElement)) {
    throw new Error('Expected fixture element')
  }

  expect(domFixtureElement3.disabled).toBe(false)

  await user.click(close())

  expect(command).toHaveBeenCalledExactlyOnceWith(1, 0, 0, 0, 0, 0)

  sendState(sampleMapState, environment)

  expect(panel.isConnected).toBe(false)
})
