import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

let environment
let root
const autosave = {
  index: 2,
  name: 'goonk-auto',
  file: 'saves/goonk-auto.vsgm1',
}
const manual = { index: 3, name: 'Duel', file: 'saves/duel.vsgm1' }
const list = {
  mode: 'load',
  lobbyReady: true,
  maps: [autosave, manual],
  selectedIndex: autosave.index,
  selectedMap: autosave.name,
}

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
  environment?.restore()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('waits for the selected manual save before enabling a load', () => {
  const command = environment.runtime._vcmiMobileCommand
  const menu = root.querySelector('.mobile-menu')
  const start = () => menu.querySelector('[data-ui="begin"]')
  sendState({ mode: 'load', lobbyReady: true }, environment)
  expect(menu.querySelector('.lobby-choice-card').disabled).toBe(true)
  expect(menu.querySelector('#mobile-map-select').options).toHaveLength(0)
  expect(start().disabled).toBe(true)
  expect(menu.querySelector('[data-delete-solo-autosave]')).toBeNull()

  sendState(list, environment)
  const choice = menu.querySelector('#mobile-map-select')
  expect(menu.querySelector('.lobby-choice-card').disabled).toBe(false)
  const removeSave = menu.querySelector('[data-delete-solo-autosave]')
  expect(removeSave.disabled).toBe(false)
  command.mockClear()

  choice.value = String(manual.index)
  choice.dispatchEvent(new Event('change', { bubbles: true }))
  expect(command).toHaveBeenCalledExactlyOnceWith(27, manual.index, 0, 0, 0, 0)
  expect(removeSave.isConnected).toBe(false)
  sendState(list, environment)
  expect(menu.querySelector('[data-delete-solo-autosave]')).toBeNull()
  expect(choice.value).toBe(String(manual.index))
  expect(start().disabled).toBe(true)

  sendState(
    { ...list, selectedIndex: manual.index, selectedMap: manual.name },
    environment,
  )
  expect(menu.querySelector('[data-delete-solo-autosave]')).toBeNull()
  expect(start().disabled).toBe(false)
  expect(start().textContent).toBe('Load game')
  expect(command).toHaveBeenCalledTimes(1)

  choice.value = String(autosave.index)
  choice.dispatchEvent(new Event('change', { bubbles: true }))
  expect(menu.querySelector('[data-delete-solo-autosave]')).toBeNull()
  expect(start().disabled).toBe(true)
  sendState(list, environment)
  const resumedAction = menu.querySelector('[data-delete-solo-autosave]')
  expect(resumedAction.disabled).toBe(false)
  expect(resumedAction).not.toBe(removeSave)
  expect(start().disabled).toBe(false)
  expect(command.mock.lastCall).toEqual([27, autosave.index, 0, 0, 0, 0])
})

it('preserves the manual save selection when cancelling an older autosave prompt', async () => {
  const unlink = vi.fn()
  environment.runtime.FS = { unlink }
  sendState(list, environment)
  const removeSave = root.querySelector('[data-delete-solo-autosave]')
  removeSave.click()
  expect(removeSave.disabled).toBe(true)

  sendState(
    { ...list, selectedIndex: manual.index, selectedMap: manual.name },
    environment,
  )
  expect(removeSave.isConnected).toBe(false)
  const focus = vi.spyOn(removeSave, 'focus')
  const dialog = () => document.querySelector('.MuiDialog-root [role="dialog"]')
  const cancel = [...dialog().querySelectorAll('button')].find(
    (button) => button.textContent.trim() === 'Cancel',
  )
  cancel.click()
  await vi.advanceTimersByTimeAsync(500)

  expect(dialog()).toBeNull()
  expect(focus).not.toHaveBeenCalled()
  expect(unlink).not.toHaveBeenCalled()
  expect(root.querySelector('#mobile-map-select').value).toBe('3')
  expect(root.querySelector('[data-ui="begin"]').disabled).toBe(false)
})
