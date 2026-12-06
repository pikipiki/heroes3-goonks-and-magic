import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

let environment

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment?.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('confirms the battle result once and returns to the map after the native receipt', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  const root = document.querySelector('#mobile-app')
  const command = environment.runtime._vcmiMobileCommand
  const result = root.querySelector('.battle-result')
  const confirm = () => result.querySelector('[data-result-confirm]')
  const snapshot = {
    mode: 'dialog',
    dialogKind: 'battle-result',
    battleResult: { won: true },
  }

  sendState(snapshot, environment)
  expect(result.hidden).toBe(false)
  expect(result.querySelector('h2').textContent).toBe('Victory')
  expect(root.querySelector('.mobile-nav [data-ui="accept"]')).toBeNull()
  confirm().click()
  expect(confirm().getAttribute('aria-busy')).toBe('true')
  sendState(snapshot, environment)
  confirm().click()
  expect(confirm().disabled).toBe(true)
  expect(command).toHaveBeenCalledExactlyOnceWith(1, 0, 0, 0, 0, 0)

  sendState({ mode: 'map', turn: true }, environment)
  expect(result.hidden).toBe(true)
  expect(root.dataset.mode).toBe('map')
  sendState(snapshot, environment)
  expect(confirm().disabled).toBe(false)
  expect(command).toHaveBeenCalledOnce()
})
