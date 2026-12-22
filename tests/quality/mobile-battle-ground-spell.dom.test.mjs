import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import {
  openBattleSurface,
  tapBattleCell,
} from './mobile-battle-surface-fixtures.mjs'
import { installMobileEnv } from './mobile-fixtures.mjs'

let environment

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment?.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('casts a ground spell only at an empty hex authorized by the engine', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  const root = document.querySelector('#mobile-app')
  const allowed = { hex: 56, x: 256, y: 238, spellTarget: true }
  const denied = { hex: 58, x: 344, y: 238, spellTarget: false }
  const waitingForIndex = { x: 432, y: 322, spellTarget: true }
  const waitingForPermission = { hex: 59, x: 388, y: 294 }
  const battle = buildRichBattleState({
    spellTargeting: true,
    selectedSpell: 'Fire Wall',
    battleCells: [allowed, denied, waitingForPermission, waitingForIndex],
  })
  const surface = openBattleSurface(environment, root, 'landscape', battle)
  surface.setPointerCapture = vi.fn()
  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    environment.runtime

  tapBattleCell(environment, surface, waitingForPermission)
  expect(command).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()
  expect(
    screen.queryByText('This spell cannot target that unit or hex.'),
  ).toBeNull()

  tapBattleCell(environment, surface, waitingForIndex)
  expect(command).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()

  tapBattleCell(environment, surface, denied)
  expect(root.querySelector('.toast-mobile').textContent).toBe(
    'This spell cannot target that unit or hex.',
  )
  expect(command).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()

  tapBattleCell(environment, surface, allowed)
  expect(command).toHaveBeenCalledExactlyOnceWith(14, 3, allowed.hex, 0, 0, 0)
  expect(pointer).not.toHaveBeenCalled()
})
