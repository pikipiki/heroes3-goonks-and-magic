import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sampleMapState,
  sendState,
} from './mobile-fixtures.mjs'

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

it('keeps the weekly forecast subscribed while open and restores focus on close', () => {
  const map = { ...sampleMapState, day: 3, weeklyRecruitsReady: false }
  sendState(map, environment)
  const calendar = app.querySelector('.mobile-calendar')
  const command = environment.runtime._vcmiMobileCommand
  command.mockClear()
  calendar.focus()
  calendar.click()
  expect(app.dataset.sheet).toBe('weekly-recruits')
  const body = app.querySelector('.sheet-body')
  expect(body.querySelector('[role="status"]').textContent).toBe(
    'Loading recruits…',
  )
  expect(command).toHaveBeenCalledExactlyOnceWith(88, 1, 0, 0, 0, 0)

  const adibou = { id: 190, key: 'goonk:adibou', name: 'Adibou', built: true }
  const town = {
    id: 12,
    name: 'Goonk',
    weeklyRecruits: [{ count: 4, growth: 1, forms: [adibou] }],
  }
  const forecast = {
    ...map,
    weeklyRecruitsReady: true,
    towns: [town],
    monsterWeekDetails: 'Next week will favor <Archangels>.',
  }
  sendState(forecast, environment)
  expect(body.querySelector('table').getAttribute('aria-label')).toBe(
    'Recruits by level',
  )
  expect(body.querySelector('tbody').textContent).toContain('Adibou')
  expect(body.querySelector('.weekly-incoming').textContent).toBe('+1')
  expect(body.querySelector('.weekly-note').textContent).toBe(
    'Next week will favor <Archangels>.',
  )
  sendState(
    {
      ...forecast,
      monsterWeekDetails: 'Monster week: Archangels.',
      towns: [
        { ...town, weeklyRecruits: [{ count: 4, growth: 2, forms: [adibou] }] },
      ],
    },
    environment,
  )
  expect(body.querySelector('.weekly-incoming').textContent).toBe('+2')
  expect(body.querySelector('.weekly-note').textContent).toBe(
    'Monster week: Archangels.',
  )

  app.querySelector('.mobile-sheet [data-ui="close-sheet"]').click()
  environment.runFrame(550)
  expect(app.dataset.sheet).toBeUndefined()
  expect(document.activeElement).toBe(calendar)
  expect(command.mock.calls).toEqual([
    [88, 1, 0, 0, 0, 0],
    [88, 0, 0, 0, 0, 0],
  ])
})

it('preserves the town selection sheet when the forecast shortcut is activated', () => {
  sendState({ ...sampleMapState, day: 3 }, environment)
  const command = environment.runtime._vcmiMobileCommand
  const calendar = app.querySelector('.mobile-calendar')
  const towns = app.querySelector('[data-ui="towns"]')
  command.mockClear()
  towns.click()
  expect(app.dataset.sheet).toBe('towns')
  const firstTown = app.querySelector('.sheet-body .mobile-card')
  expect(firstTown.textContent).toBe('Steadwick')

  calendar.click()
  expect(app.dataset.sheet).toBe('towns')
  expect(firstTown.isConnected).toBe(true)
  expect(command).not.toHaveBeenCalled()

  app.querySelector('.mobile-sheet [data-ui="close-sheet"]').click()
  calendar.click()
  expect(app.dataset.sheet).toBe('weekly-recruits')
  expect(command).toHaveBeenCalledExactlyOnceWith(88, 1, 0, 0, 0, 0)
  app.querySelector('.mobile-sheet [data-ui="close-sheet"]').click()
})
