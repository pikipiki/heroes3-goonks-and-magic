import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'
import { bookState } from './spellbook-fixtures.mjs'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  installScreenComponents().dispose()
  document.body.replaceChildren()
})

it('reuses the acknowledged spell through the mobile spellbook', async () => {
  vi.useFakeTimers()
  const environment = installMobileEnv({ language: 'fr' })
  try {
    await import('../../web/mobile.mjs')
    const root = document.querySelector('#mobile-app')
    const command = environment.runtime._vcmiMobileCommand
    const battle = { mode: 'battle', round: 2, heroId: 7, heroMana: 20 }
    sendState(battle, environment)
    sendState(bookState(), environment)
    command.mockClear()
    root.querySelector('[data-cast-spell]').click()
    expect(command).toHaveBeenCalledExactlyOnceWith(49, 15, 0, 0, 0, 0)
    sendState({ ...battle, spellTargeting: true }, environment)
    sendState({ ...battle, heroMana: 15 }, environment)

    sendState(bookState({}, { mana: 15 }), environment)
    const reuse = root.querySelector('[data-reuse]')
    expect(reuse.disabled).toBe(false)
    expect(reuse.textContent).toContain('Magic <Arrow>')
    command.mockClear()
    reuse.click()
    expect(command).toHaveBeenCalledExactlyOnceWith(49, 15, 0, 0, 0, 0)
  } finally {
    environment.restore()
  }
})
