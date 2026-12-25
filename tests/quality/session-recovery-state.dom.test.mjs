import { afterEach, expect, it, vi } from 'vitest'
import {
  createSessionRecovery,
  installSessionRecovery,
  listLocalSaves,
} from '../../web/session-recovery.mjs'
import { announceDocumentReady } from './browser-signal-fixtures.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import {
  emitState,
  fakeFs,
  fakeWindow,
  loadState,
  recoveryWith,
  resetRecoveryTest,
  stubDialog,
} from './session-recovery-fixtures.mjs'

const dialogs = () =>
  [...document.body.children].filter(({ tagName }) => tagName === 'DIALOG')

const recoveries = () =>
  dialogs().filter(({ classList }) => classList.contains('session-recovery'))

afterEach(resetRecoveryTest)

it('keeps non-empty saves, newest first then by name', () => {
  const saves = listLocalSaves(
    fakeFs({
      'B.vsgm1': { size: 10, mtime: 5 },
      'a.VSGM1': { size: 3, mtime: 5 },
      'old.vsgm1': { size: 4, mtime: 1 },
      'empty.vsgm1': { size: 0, mtime: 9 },
      'broken.vsgm1': new Error('stat failed'),
      'notes.txt': { size: 1, mtime: 9 },
      'dated.vsgm1': { size: 2, mtime: 'not a date' },
    }),
  )

  expect(saves).toEqual([
    { name: 'a', modified: 5 },
    { name: 'b', modified: 5 },
    { name: 'old', modified: 1 },
    { name: 'dated', modified: 0 },
  ])
})

it('returns an empty list when the save folder cannot be read', () => {
  expect(listLocalSaves(undefined)).toEqual([])
  expect(
    listLocalSaves({
      readdir() {
        throw new Error('missing')
      },
    }),
  ).toEqual([])
})

it('uses the default status, clock and callbacks', () => {
  const command = vi.fn()
  const recovery = createSessionRecovery({ listSaves: () => [], command })

  expect(recovery.phase).toBe('idle')

  recovery.update({ mode: 'menu' })

  expect(recovery.phase).toBe('done')
  expect(recovery.intercept).toBe(false)
  expect(command).not.toHaveBeenCalled()
})

it('resumes the newest compatible save after the choice delay', () => {
  const run = recoveryWith()

  run.recovery.update({ mode: 'menu' })

  expect(run.recovery.phase).toBe('opening')
  expect(run.command).toHaveBeenLastCalledWith(23)
  expect(run.recovery.intercept).toBe(true)

  run.recovery.update({ mode: 'load', lobbyReady: false })

  expect(run.recovery.phase).toBe('opening')

  run.recovery.update(loadState())

  expect(run.recovery.phase).toBe('selecting')
  expect(run.command).toHaveBeenLastCalledWith(27, 7)
  expect(run.last()).toMatchObject({ save: 'Saves/Quest.vsgm1' })

  run.recovery.update(loadState({ selectedIndex: 2 }))

  expect(run.recovery.phase).toBe('selecting')

  run.recovery.update(loadState({ selectedIndex: 7 }))

  expect(run.recovery.phase).toBe('ready')
  expect(run.last()).toMatchObject({
    phase: 'ready',
    scenario: 'quest map',
    busy: true,
    canDismiss: true,
  })

  run.recovery.update(loadState({ selectedIndex: 7 }))

  expect(run.recovery.phase).toBe('ready')

  run.advance(1800)
  run.recovery.update(loadState({ selectedIndex: 7 }))

  expect(run.recovery.phase).toBe('starting')
  expect(run.command).toHaveBeenLastCalledWith(22)
  expect(run.last()).toMatchObject({ canDismiss: false, busy: true })
  expect(run.recovery.dismiss()).toBe(false)

  run.recovery.update({ mode: 'map', day: 1 })

  expect(run.recovery.phase).toBe('done')

  const calls = run.onStatus.mock.calls.length

  run.recovery.update({ mode: 'town', townId: 4 })

  expect(run.onStatus.mock.calls.length).toBe(calls)

  run.recovery.update({ mode: 'menu' })
  run.recovery.update({ mode: 'load', lobbyReady: true })

  expect(run.recovery.phase).toBe('done')
})

it('accepts hero snapshots and ignores game screens without a snapshot', () => {
  const run = recoveryWith()

  run.recovery.update({ mode: 'dialog' })

  expect(run.recovery.phase).toBe('done')

  const other = recoveryWith()

  other.recovery.update({ mode: 'battle', heroId: 2 })

  expect(other.recovery.phase).toBe('done')
})

it('fails when no listed save is compatible and when listing throws', () => {
  const run = recoveryWith()

  run.recovery.update({ mode: 'menu' })
  run.recovery.update({ mode: 'load', lobbyReady: true })

  expect(run.recovery.phase).toBe('failed')
  expect(run.last()).toMatchObject({
    error: 'No compatible local save found. Choose a game manually.',
    requiresReload: false,
    busy: false,
  })

  const broken = recoveryWith({
    listSaves() {
      throw new Error('fs down')
    },
  })

  broken.recovery.update({ mode: 'menu' })

  expect(broken.last()).toMatchObject({
    phase: 'failed',
    error: 'Error: fs down',
  })
})

it('reports a failure thrown while reading the native list', () => {
  const run = recoveryWith()

  run.recovery.update({ mode: 'menu' })

  const state = loadState()

  Object.defineProperty(state, 'maps', {
    get() {
      throw new Error('bad maps')
    },
  })
  run.recovery.update(state)

  expect(run.last()).toMatchObject({
    phase: 'failed',
    error: 'Error: bad maps',
  })
})

it('finishes immediately without candidates, when skipped, hosted or already in game', () => {
  for (const options of [
    { listSaves: () => [{ name: 'goonk-online-auto' }] },
    { skipResume: true },
    { hosted: true },
  ]) {
    const run = recoveryWith(options)

    run.recovery.update({ mode: 'menu' })

    expect(run.recovery.phase).toBe('done')
    expect(run.command).not.toHaveBeenCalled()
  }

  const run = recoveryWith()

  run.recovery.update({ mode: 'lobby' })

  expect(run.recovery.phase).toBe('done')
})

it('installs on load once the document is ready', async () => {
  stubDialog()

  for (const dialog of dialogs()) dialog.remove()

  vi.resetModules()
  await import('../../web/session-recovery.mjs')

  expect(recoveries()).toHaveLength(1)
})

it('waits for DOMContentLoaded while the document is loading', async () => {
  stubDialog()
  vi.resetModules()

  const state = vi
    .spyOn(document, 'readyState', 'get')
    .mockReturnValue('loading')

  await import('../../web/session-recovery.mjs')

  expect(recoveries()).toHaveLength(0)

  state.mockRestore()
  announceDocumentReady()

  expect(recoveries()).toHaveLength(1)
})

it('does nothing outside a browser', async () => {
  vi.resetModules()
  vi.stubGlobal('window', undefined)
  await import('../../web/session-recovery.mjs')
  vi.unstubAllGlobals()

  expect(recoveries()).toHaveLength(0)
})
