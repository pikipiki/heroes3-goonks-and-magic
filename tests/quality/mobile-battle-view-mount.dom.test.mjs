import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { mobileShell } from './battle-player-fixtures.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import { openBattleSurface } from './mobile-battle-surface-fixtures.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'

let environment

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

  expect(original.textContent).toBe('Zoom in')

  await player.user.click(original)

  expect(original.textContent).toBe('Full view')

  sendState(battle, environment)

  expect(camera()).toBe(original)

  sendState({ mode: 'map', turn: true }, environment)

  expect(original.isConnected).toBe(false)
  expect(camera()).toBeNull()

  openBattleSurface(environment, root, 'landscape', battle)

  const current = camera()

  expect(current).not.toBe(original)
  expect(current.textContent).toBe('Zoom in')

  original.click()

  expect(current.textContent).toBe('Zoom in')

  await player.user.click(current)

  expect(current.textContent).toBe('Full view')
  expect(environment.runtime._vcmiMobileCommand).not.toHaveBeenCalled()
})
