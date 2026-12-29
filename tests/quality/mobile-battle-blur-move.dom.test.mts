import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { battlePlayer, mobileShell } from './battle-player-fixtures.mjs'
import { signalWindow } from './browser-signal-fixtures.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mts'
import {
  openBattleSurface,
  tapBattleCell,
} from './mobile-battle-surface-fixtures.mjs'
import { installMobileEnv } from './mobile-fixtures.mjs'

let environment: ReturnType<typeof installMobileEnv> | undefined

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

  const root = mobileShell()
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
  const player = battlePlayer()
  const { action } = player
  const picks = environment.runtime._vcmiMobilePointer

  tapBattleCell(environment, surface, moveCell)

  expect(picks).toHaveBeenLastCalledWith(moveCell.x, moveCell.y, 0)
  expect(action().disabled).toBe(false)

  signalWindow('blur')
  await player.user.click(action())

  expect(command).not.toHaveBeenCalled()

  environment.runFrame(540)
  tapBattleCell(environment, surface, moveCell)

  expect(picks).toHaveBeenCalledTimes(2)

  await player.user.click(action())

  expect(command).toHaveBeenCalledExactlyOnceWith(14, 4, moveCell.hex, 0, 0, 0)
})
