import { afterEach, expect, it, vi } from 'vitest'
import {
  createSessionRecovery,
  installSessionRecovery,
  listLocalSaves,
} from '../../web/session-recovery.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import {
  emitState,
  fakeFs,
  fakeWindow,
  loadState,
  recoveryWith,
  resetRecoveryTest,
  stubDialog,
} from './session-recovery-fixtures.mts'

import type { CustomGame } from '../../src/browser/recovery-progress.mts'

afterEach(resetRecoveryTest)

it.each([
  [{ campaign: true }, [47]],
  [{ newGame: true }, [20]],
  [{ manual: true }, [23]],
])('opens the requested menu flow %o', (options, call) => {
  const run = recoveryWith(options)

  run.recovery.update({ mode: 'menu' })

  expect(run.recovery.phase).toBe('dismissed')
  expect(run.command).toHaveBeenCalledWith(...call)
})

it('configures a custom game once the lobby is ready', () => {
  const custom: CustomGame = [4, 2, 108, 1, 0]
  const run = recoveryWith({ custom })

  run.recovery.update({ mode: 'menu' })

  expect(run.recovery.phase).toBe('custom-opening')
  expect(run.command).toHaveBeenLastCalledWith(20, 2)

  run.recovery.update({ mode: 'lobby', lobbyReady: false })

  expect(run.recovery.phase).toBe('custom-opening')

  run.recovery.update({ mode: 'lobby', lobbyReady: true })

  expect(run.recovery.phase).toBe('custom-configuring')
  expect(run.command).toHaveBeenLastCalledWith(48, ...custom)

  run.recovery.update({ mode: 'lobby', lobbyReady: true })

  expect(run.recovery.phase).toBe('custom-configuring')

  run.recovery.update({ mode: 'lobby', lobbyReady: true, customMap: true })

  expect(run.recovery.phase).toBe('dismissed')
  expect(run.recovery.intercept).toBe(false)

  run.recovery.update({ mode: 'lobby', lobbyReady: true })

  expect(run.recovery.phase).toBe('dismissed')
})

it('times out stalled phases and keeps progress after wake', () => {
  const run = recoveryWith()

  run.recovery.tick()

  expect(run.recovery.phase).toBe('idle')

  run.recovery.update({ mode: 'menu' })
  run.advance(60000)
  run.recovery.tick()

  expect(run.recovery.phase).toBe('opening')

  run.advance(1)
  run.recovery.wake()
  run.recovery.tick()

  expect(run.recovery.phase).toBe('opening')

  run.advance(60001)
  run.recovery.tick()

  expect(run.last()).toMatchObject({
    phase: 'failed',
    error: 'Resuming the game is taking too long.',
  })

  const idle = recoveryWith()

  idle.recovery.update({ mode: 'map', day: 2 })
  idle.advance(60001)
  idle.recovery.tick()

  expect(idle.recovery.phase).toBe('done')
})

it('returns to the menu from a failed resume, through native screens', () => {
  const run = recoveryWith()

  run.recovery.update({ mode: 'menu' })
  run.recovery.update({ mode: 'load', lobbyReady: true })

  expect(run.recovery.phase).toBe('failed')
  expect(run.recovery.dismiss()).toBe(true)
  expect(run.recovery.phase).toBe('returning')
  expect(run.command).toHaveBeenLastCalledWith(0)
  expect(run.last()).toMatchObject({ canDismiss: false })

  run.command.mockClear()
  run.recovery.update({ mode: 'load' })

  expect(run.command).not.toHaveBeenCalled()

  run.recovery.update({ mode: 'lobby' })

  expect(run.command).toHaveBeenCalledWith(0)

  run.recovery.update({ mode: 'map' })

  expect(run.recovery.phase).toBe('returning')

  run.recovery.update({ mode: 'menu' })

  expect(run.recovery.phase).toBe('dismissed')
})

it('ignores the menu while returning before any native screen was closed', () => {
  const onMenu = vi.fn()
  const run = recoveryWith({ onMenu })

  run.recovery.update({ mode: 'menu' })

  expect(run.recovery.dismiss()).toBe(true)
  expect(run.recovery.phase).toBe('returning')

  run.recovery.update({ mode: 'menu' })

  expect(run.recovery.phase).toBe('returning')

  run.advance(60001)
  run.recovery.tick()

  expect(run.recovery.phase).toBe('dismissed')
  expect(onMenu).toHaveBeenCalledWith({ mode: 'menu' })
})

it('reports a stuck return and then asks for a reload', () => {
  const onRestart = vi.fn()
  const run = recoveryWith({ onRestart })

  run.recovery.update({ mode: 'menu' })
  run.recovery.update({ mode: 'load', lobbyReady: true })
  run.recovery.dismiss()
  run.recovery.update({ mode: 'dialog' })
  run.advance(60001)
  run.recovery.tick()

  expect(run.last()).toMatchObject({
    phase: 'failed',
    error: 'Returning to the main menu is taking too long.',
    requiresReload: true,
  })
  expect(run.recovery.dismiss()).toBe(true)
  expect(onRestart).toHaveBeenCalledOnce()
})

it('dismisses a failure straight to the menu', () => {
  const onMenu = vi.fn()
  const run = recoveryWith({
    onMenu,
    listSaves() {
      throw new Error('no fs')
    },
  })

  run.recovery.update({ mode: 'menu' })

  expect(run.recovery.dismiss()).toBe(true)
  expect(run.recovery.phase).toBe('dismissed')
  expect(onMenu).toHaveBeenCalledWith({ mode: 'menu' })
})

it('reloads after a started load failed', () => {
  const onRestart = vi.fn()
  const run = recoveryWith({ onRestart })

  run.recovery.update({ mode: 'menu' })
  run.recovery.update(loadState())
  run.recovery.update(loadState({ selectedIndex: 7 }))
  run.advance(1800)
  run.recovery.update(loadState({ selectedIndex: 7 }))
  run.advance(60001)
  run.recovery.tick()

  expect(run.last()).toMatchObject({ phase: 'failed', requiresReload: true })
  expect(run.recovery.dismiss()).toBe(true)
  expect(onRestart).toHaveBeenCalledOnce()
})

it('uses no-op restart and menu callbacks by default', () => {
  let now = 0
  const command = vi.fn()
  const failing = createSessionRecovery({
    listSaves: () => [{ name: 'quest' }],
    command,
    clock: () => now,
  })

  failing.update({ mode: 'menu' })
  failing.update({ mode: 'load', lobbyReady: true, maps: [{ index: 1 }] })

  expect(failing.phase).toBe('failed')

  failing.update({ mode: 'menu' })

  expect(failing.dismiss()).toBe(true)
  expect(failing.phase).toBe('dismissed')

  const started = createSessionRecovery({
    listSaves: () => [{ name: 'quest' }],
    command,
    clock: () => now,
  })

  const state = (extra?: {
    selectedIndex: number
  }): {
    mode: string
    lobbyReady: boolean
    maps: { index: number; name: string }[]
    selectedIndex?: number
  } => ({
    mode: 'load',
    lobbyReady: true,
    maps: [{ index: 2, name: 'quest.vsgm1' }],
    ...extra,
  })

  started.update({ mode: 'menu' })
  started.update(state())
  started.update(state({ selectedIndex: 2 }))
  now = 5000
  started.update(state({ selectedIndex: 2 }))
  now = 70000
  started.tick()

  expect(started.dismiss()).toBe(true)
  expect(started.phase).toBe('failed')
})

it('dismisses before any state arrives', () => {
  const run = recoveryWith()

  expect(run.recovery.dismiss()).toBe(true)
  expect(run.recovery.phase).toBe('returning')
  expect(run.command).not.toHaveBeenCalled()

  run.recovery.update({ mode: 'menu' })

  expect(run.recovery.phase).toBe('returning')
})
