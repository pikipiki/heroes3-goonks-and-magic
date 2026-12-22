import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'
import { controlNetworkLimits } from './network-limit-fixture.mjs'

let environment

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  environment?.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

const nest = {
  id: 150,
  key: 'goonk:dwellingLvl8',
  name: "Adibou's Nest",
  allowed: true,
  built: false,
  state: 7,
  cost: [0, 0, 0, 0, 0, 0, 100],
}
const royalNest = {
  ...nest,
  id: 151,
  key: 'goonk:dwellingUpLvl8',
  name: "Adibou's Royal Nest",
  allowed: false,
  state: 8,
  missingPrerequisites: [nest.id],
}

it('opens the required Royal Nest project from Royal Adibou in the recruitment hall', async () => {
  vi.useFakeTimers()
  const limits = controlNetworkLimits()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  const root = document.querySelector('#mobile-app')
  const royal = {
    id: 251,
    level: 7,
    rank: 1,
    name: 'Royal Adibou',
    built: false,
    count: 0,
    requiredBuildingId: royalNest.id,
  }

  sendState(
    {
      mode: 'fort',
      turn: true,
      townName: 'Goonkbourg',
      townFaction: 'goonk:goonk',
      armyTownId: 7,
      resources: [0, 0, 0, 0, 0, 0, 1000],
      fortFamilies: [{ level: 7, count: 0, variants: [royal] }],
      buildings: [nest, royalNest],
    },
    environment,
  )
  const help = root.querySelector('[data-hall-build]')
  expect(help.hidden).toBe(false)
  expect(root.querySelector('[data-hall-buy]')).toBeNull()
  help.click()
  expect(limits.map((limit) => limit.duration)).toEqual([1600])
  limits[0].expire()
  await vi.advanceTimersByTimeAsync(1_650)

  expect(root.dataset.sheet).toBe('build')
  const sheet = root.querySelector('.mobile-sheet')
  expect(sheet.dataset.buildingView).toBe('detail')
  expect(sheet.querySelector('[data-building-action]')).toBeNull()
  expect(
    sheet.querySelector('[data-building-prerequisite="150"]'),
  ).not.toBeNull()
  expect(
    environment.runtime._vcmiMobileCommand.mock.calls.map(([code]) => code),
  ).toEqual([60])
})
