import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import { openBattleSurface } from './mobile-battle-surface-fixtures.mjs'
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

it('restores the autocombat button after the engine fails to acknowledge it', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  const root = document.querySelector('#mobile-app')
  const ready = buildRichBattleState({ autoCombat: false, canAutoCombat: true })
  openBattleSurface(environment, root, 'landscape', ready)
  const auto = root.querySelector('[data-ui="battle-auto"]')
  const command = environment.runtime._vcmiMobileCommand

  auto.click()
  expect(auto.getAttribute('aria-busy')).toBe('true')
  expect(auto.disabled).toBe(true)
  expect(command).toHaveBeenCalledExactlyOnceWith(44, 1, 0, 0, 0, 0)

  sendState({ ...ready, canAutoCombat: false }, environment)
  vi.advanceTimersByTime(8_250)
  expect(auto.getAttribute('aria-busy')).toBe('false')
  expect(root.querySelector('.toast-mobile').textContent).toBe(
    'Autocombat did not respond. Try again.',
  )
  expect(command).toHaveBeenCalledOnce()

  sendState(ready, environment)
  expect(auto.disabled).toBe(false)
  expect(auto.getAttribute('aria-pressed')).toBe('false')
  auto.click()
  sendState({ ...ready, autoCombat: true }, environment)
  expect(auto.getAttribute('aria-busy')).toBe('false')
  expect(auto.getAttribute('aria-pressed')).toBe('true')
  expect(command.mock.calls).toEqual([
    [44, 1, 0, 0, 0, 0],
    [44, 1, 0, 0, 0, 0],
  ])
})
