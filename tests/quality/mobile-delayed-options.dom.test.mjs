import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

let environment
let root

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  root = document.querySelector('#mobile-app')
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
  const map = root.querySelector('#mobile-map-select')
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

it('keeps recruitment controls unavailable until stock arrives from the engine', () => {
  const command = environment.runtime._vcmiMobileCommand
  sendState({ mode: 'town', turn: true }, environment)
  sendState(
    { mode: 'recruit', turn: true, recruitUnit: { id: 2 } },
    environment,
  )
  command.mockClear()
  const buy = () =>
    root.querySelector('.mobile-nav [data-ui="confirm-recruit"]')
  const quantity = () => root.querySelector('#recruit-number')
  expect(quantity().disabled).toBe(true)
  expect(buy().disabled).toBe(true)
  buy().click()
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
  buy().click()
  expect(command.mock.calls).toEqual([
    [31, 2, 0, 0, 0, 0],
    [32, 0, 0, 0, 0, 0],
  ])
})
