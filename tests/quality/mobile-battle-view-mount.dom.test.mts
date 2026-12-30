import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { mobileShell } from './battle-player-fixtures.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mts'
import { openBattleSurface } from './mobile-battle-surface-fixtures.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mts'
import { playerControls } from './mobile-user-fixtures.mts'

let environment: ReturnType<typeof installMobileEnv>

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment?.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('mounts the camera button only in battle and discards presses from the previous battle', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')

  const root = mobileShell()
  const player = playerControls(root)

  const camera = () => player.findButton('Changer la vue du combat')

  expect(camera()).toBeNull()

  const battle = buildRichBattleState()

  openBattleSurface(environment, root, 'landscape', battle)

  const original = camera()

  if (original === null) {
    throw new Error('Expected fixture value')
  }

  expect(original.textContent).toBe('Zoom in')

  await player.user.click(original)

  if (original === null) {
    throw new Error('Expected fixture value')
  }

  expect(original.textContent).toBe('Full view')

  sendState(battle, environment)

  expect(camera()).toBe(original)

  sendState({ mode: 'map', turn: true }, environment)

  if (original === null) {
    throw new Error('Expected fixture value')
  }

  expect(original.isConnected).toBe(false)
  expect(camera()).toBeNull()

  openBattleSurface(environment, root, 'landscape', battle)

  const current = camera()

  expect(current).not.toBe(original)

  if (current === null) {
    throw new Error('Expected fixture value')
  }

  expect(current.textContent).toBe('Zoom in')

  if (original === null) {
    throw new Error('Expected fixture value')
  }

  original.click()

  if (current === null) {
    throw new Error('Expected fixture value')
  }

  expect(current.textContent).toBe('Zoom in')

  await player.user.click(current)

  if (current === null) {
    throw new Error('Expected fixture value')
  }

  expect(current.textContent).toBe('Full view')
  expect(environment.runtime._vcmiMobileCommand).not.toHaveBeenCalled()
})
