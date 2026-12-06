import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

let environment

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

it('unmounts the scenario controls during play and rebuilds them on return', () => {
  const app = document.querySelector('#mobile-app')
  const command = environment.runtime._vcmiMobileCommand
  const scenario = { index: 4, name: 'Duel', width: 144, castleChoice: true }
  const lobby = {
    mode: 'lobby',
    lobbyReady: true,
    selectedMap: scenario.name,
    maps: [scenario],
    difficulty: 1,
  }
  for (const turn of [1, 2, 3]) {
    sendState(lobby, environment)
    expect(app.querySelectorAll('.mobile-menu')).toHaveLength(1)
    const difficulty = app.querySelector('#mobile-difficulty')
    expect(difficulty.isConnected).toBe(true)

    sendState({ mode: 'map', turn: true, day: turn }, environment)
    expect(app.querySelector('.mobile-menu')).toBeNull()
    expect(difficulty.isConnected).toBe(false)
    expect(difficulty.onchange).toBeNull()
    command.mockClear()
    difficulty.dispatchEvent(new Event('change', { bubbles: true }))
    expect(command).not.toHaveBeenCalled()

    sendState({ mode: 'menu' }, environment)
    expect(app.querySelectorAll('.mobile-menu')).toHaveLength(1)
    expect(app.querySelector('[data-action="20"]')).not.toBeNull()
    expect(app.querySelector('#mobile-difficulty')).toBeNull()
  }
})
