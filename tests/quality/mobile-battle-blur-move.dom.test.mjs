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

it('requires a new battle preview after the window loses focus', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  const root = document.querySelector('#mobile-app')
  const moveCell = {
    hex: 56,
    x: 256,
    y: 238,
    reachable: true,
    actionLabel: 'Move',
  }
  const battle = buildRichBattleState({ battleCells: [moveCell] })
  const surface = openBattleSurface(environment, root, 'landscape', battle)
  surface.setPointerCapture = vi.fn()
  const command = environment.runtime._vcmiMobileCommand
  const action = () => root.querySelector('[data-ui="battle-action"]')
  const picks = environment.runtime._vcmiMobilePointer

  tapBattleCell(environment, surface, moveCell)
  expect(picks).toHaveBeenLastCalledWith(moveCell.x, moveCell.y, 0)
  expect(action().disabled).toBe(false)
  window.dispatchEvent(new Event('blur'))
  action().click()
  expect(command).not.toHaveBeenCalled()

  environment.runFrame(540)
  tapBattleCell(environment, surface, moveCell)
  expect(picks).toHaveBeenCalledTimes(2)
  action().click()
  expect(command).toHaveBeenCalledExactlyOnceWith(14, 4, moveCell.hex, 0, 0, 0)
})
