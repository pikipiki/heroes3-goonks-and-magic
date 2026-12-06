import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

let environment
let mobile

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  mobile = document.querySelector('#mobile-app')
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

it('locks random map actions until native confirmation and recovers from timeout', () => {
  sendState(lobby, environment)
  const command = environment.runtime._vcmiMobileCommand
  const generate = () => mobile.querySelector('[data-custom-generate]')
  const start = () => mobile.querySelector('[data-ui=begin]')
  const status = () => mobile.querySelector('.lobby-status').textContent
  expect(generate().disabled).toBe(false)
  expect(start().disabled).toBe(false)
  command.mockClear()

  generate().click()
  expect(command).toHaveBeenCalledExactlyOnceWith(48, 2, 1, 144, 0, -1)
  expect(generate().disabled).toBe(true)
  expect(start().disabled).toBe(true)
  expect(generate().getAttribute('aria-busy')).toBe('true')

  vi.advanceTimersByTime(29999)
  expect(generate().disabled).toBe(true)
  vi.advanceTimersByTime(1)
  expect(generate().disabled).toBe(false)
  expect(start().disabled).toBe(false)
  expect(status()).toBe('Could not prepare the custom map. Try again.')

  generate().click()
  expect(command).toHaveBeenNthCalledWith(2, 48, 2, 1, 144, 0, -1)
  sendState(
    {
      ...lobby,
      customMap: true,
      customMapOptions: { players: 2, humans: 1, size: 144, levels: 1 },
    },
    environment,
  )
  expect(command).toHaveBeenNthCalledWith(3, 22, 0, 0, 0, 0, 0)
  expect(generate().disabled).toBe(true)

  vi.advanceTimersByTime(89999)
  expect(generate().disabled).toBe(true)
  vi.advanceTimersByTime(1)
  expect(generate().disabled).toBe(false)
  expect(start().disabled).toBe(false)
  expect(status()).toBe('Starting took too long. You can retry.')
  expect(command).toHaveBeenCalledTimes(3)
})

it('keeps the adventure locked until a WoG rule is acknowledged by the engine', () => {
  const wogLobby = {
    ...lobby,
    wogOptionsEditable: true,
    wogOptions: [-1, -1, -1, -1, -1, -1],
  }
  sendState(wogLobby, environment)
  const command = environment.runtime._vcmiMobileCommand
  const form = mobile.querySelector('.wog-options')
  const start = () => mobile.querySelector('[data-ui=begin]')
  const eightTiers = form.querySelector('input[data-wog-option="5"][value="1"]')
  const commander = form.querySelector('input[data-wog-option="0"][value="0"]')
  expect(start().disabled).toBe(false)
  command.mockClear()

  eightTiers.click()
  expect(command).toHaveBeenCalledExactlyOnceWith(109, 5, 1, 0, 0, 0)
  expect(form.getAttribute('aria-busy')).toBe('true')
  expect(start().disabled).toBe(true)
  expect(commander.disabled).toBe(true)
  commander.click()
  expect(command).toHaveBeenCalledOnce()

  sendState({ ...wogLobby, wogOptions: [-1, -1, -1, -1, -1, 1] }, environment)
  expect(form.getAttribute('aria-busy')).toBe('false')
  expect(eightTiers.checked).toBe(true)
  expect(start().disabled).toBe(false)
  expect(commander.disabled).toBe(false)
})
