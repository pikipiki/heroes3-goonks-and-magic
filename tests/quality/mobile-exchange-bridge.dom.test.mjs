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
let environment
let app

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  app = document.querySelector('#mobile-app')
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('keeps the classic exchange until the engine allows the mobile view', () => {
  const command = environment.runtime._vcmiMobileCommand
  const panel = app.querySelector('.hero-exchange-page')
  const mobileView = () => app.querySelector('[data-ui="exchange-mobile"]')
  sendState(
    { ...exchange, heroExchange: { heroes, classicOnly: true } },
    environment,
  )
  expect(panel.hidden).toBe(true)
  expect(mobileView().textContent).toBe('Mobile view')
  expect(app.querySelector('[data-ui="exchange-close"]').textContent).toBe(
    'Close exchange',
  )
  command.mockClear()

  mobileView().click()
  expect(panel.hidden).toBe(true)
  sendState(exchange, environment)
  mobileView().click()
  expect(panel.hidden).toBe(false)
  expect(mobileView()).toBeNull()
  expect(command).not.toHaveBeenCalled()
  panel.querySelector('[data-exchange-close]').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(93, 0, 0, 0, 0, 0)
  sendState(sampleMapState, environment)
  expect(panel.hidden).toBe(true)
})

it('keeps a native garrison exchange on screen while the campaign is loading', () => {
  const command = environment.runtime._vcmiMobileCommand
  const panel = app.querySelector('.hero-exchange-page')
  const close = () => panel.querySelector('[data-exchange-close]')
  const garrison = {
    ...exchange,
    heroExchange: { heroes, troopsOnly: true, garrison: true },
  }
  sendState(garrison, environment)
  expect(panel.hidden).toBe(false)
  expect(close().disabled).toBe(false)
  command.mockClear()

  sendState({ ...sampleMapState, campaignPending: true }, environment)
  expect(app.dataset.mode).toBe('hero-exchange')
  expect(panel.hidden).toBe(false)
  expect(close().disabled).toBe(true)
  close().click()
  expect(command).not.toHaveBeenCalled()

  sendState(garrison, environment)
  expect(close().disabled).toBe(false)
  close().click()
  expect(command).toHaveBeenCalledExactlyOnceWith(1, 0, 0, 0, 0, 0)
  sendState(sampleMapState, environment)
  expect(panel.hidden).toBe(true)
})
