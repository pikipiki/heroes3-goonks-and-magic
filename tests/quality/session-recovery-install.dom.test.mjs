import { afterEach, beforeEach, expect, it, vi } from 'vitest'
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
} from './session-recovery-fixtures.mjs'

afterEach(resetRecoveryTest)
beforeEach(() => {
  for (const dialog of document.querySelectorAll('dialog')) dialog.remove()
})

it('shows progress, closes when done and cleans its timer', () => {
  stubDialog()
  const command = vi.fn()
  const win = fakeWindow('https://game.test/play?x=1', {
    Module: {
      _vcmiMobileCommand: command,
      FS: fakeFs({ 'last.vsgm1': { size: 2, mtime: 3 } }),
    },
  })
  const { recovery, dispose } = installSessionRecovery({ win, doc: document })
  const dialog = document.querySelector('dialog.session-recovery')
  expect(dialog.querySelector('h2').textContent).toBe('Resume your game')
  expect(dialog.querySelector('button')).toBeNull()
  const listener = vi.fn()
  win.addEventListener('goonk-state', listener)
  emitState(win, { mode: 'menu' })
  expect(listener).not.toHaveBeenCalled()
  expect(command).toHaveBeenCalledWith(23, 0, 0, 0, 0, 0)
  expect(dialog.open).toBe(true)
  expect(dialog.querySelector('button')).not.toBeNull()
  expect(dialog.dataset.busy).toBe('true')
  expect(dialog.querySelector('p').textContent).toBe(
    'Looking for the latest save on this device…',
  )
  emitState(win, {
    mode: 'load',
    lobbyReady: true,
    maps: [{ index: 1, name: 'last.vsgm1' }],
  })
  emitState(win, {
    mode: 'load',
    lobbyReady: true,
    selectedIndex: 1,
    maps: [{ index: 1, name: 'last.vsgm1' }],
  })
  expect(win.goonkSessionRecovery.phase).toBe('ready')
  expect(dialog.querySelector('p').textContent).toBe(
    'Resuming your latest save…',
  )
  const tick = win.setInterval.mock.calls[0][0]
  vi.spyOn(recovery, 'tick')
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    get: () => true,
  })
  tick()
  expect(recovery.tick).not.toHaveBeenCalled()
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    get: () => false,
  })
  tick()
  expect(recovery.tick).toHaveBeenCalledOnce()
  const wake = vi.spyOn(recovery, 'wake')
  document.dispatchEvent(new Event('visibilitychange'))
  win.dispatchEvent(new Event('pageshow'))
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    get: () => true,
  })
  document.dispatchEvent(new Event('visibilitychange'))
  expect(wake).toHaveBeenCalledTimes(2)
  emitState(win, { mode: 'map', day: 1 })
  expect(listener).toHaveBeenCalledOnce()
  expect(dialog.open).toBe(false)
  expect(dialog.querySelector('button')).toBeNull()
  dispose()
  expect(win.clearInterval).toHaveBeenCalledWith(42)
  expect(dialog.isConnected).toBe(false)
  const stoppedCalls = command.mock.calls.length
  wake.mockClear()
  emitState(win, { mode: 'menu' })
  expect(listener).toHaveBeenCalledTimes(2)
  expect(command).toHaveBeenCalledTimes(stoppedCalls)
  document.dispatchEvent(new Event('visibilitychange'))
  win.dispatchEvent(new Event('pageshow'))
  expect(wake).not.toHaveBeenCalled()
  delete document.hidden
})

it('releases the active recovery dialog and its MUI portal on disposal', async () => {
  stubDialog()
  const win = fakeWindow('https://game.test/', {
    Module: {
      FS: fakeFs({ 'last.vsgm1': { size: 2, mtime: 3 } }),
    },
  })
  const { dispose } = installSessionRecovery({ win, doc: document })
  const dialog = document.querySelector('dialog.session-recovery')
  emitState(win, { mode: 'menu' })
  expect(dialog.closest('.MuiDialog-root')).not.toBeNull()
  expect(dialog.querySelector('button').textContent).toBe('Choose another game')

  dispose()
  await vi.waitFor(() => {
    expect(dialog.isConnected).toBe(false)
    expect(document.querySelector('.MuiDialog-root')).toBeNull()
  })
})

it('reads URL flags, shows the scenario and lets the player leave or reload', () => {
  stubDialog()
  const win = fakeWindow(
    'https://game.test/?choose-save=1&new-game=1&new-campaign=1&skip-autoresume&custom-game=[4,2,108,1,0]',
    { goonkHostedAlerts: true },
  )
  const { recovery } = installSessionRecovery({ win, doc: document })
  const href = win.location.href
  expect(href).not.toMatch(
    /choose-save|new-game|new-campaign|skip-autoresume|custom-game/,
  )
  expect(win.history.replaceState).toHaveBeenCalledTimes(5)
  const dialog = document.querySelector('dialog.session-recovery')
  emitState(win, { mode: 'menu' })
  const button = dialog.querySelector('button')
  expect(recovery.phase).toBe('custom-opening')
  expect(dialog.querySelector('p').textContent).toBe('Preparing game options…')
  expect(button.textContent).toBe('Choose another game')
  emitState(win, { mode: 'lobby', lobbyReady: true })
  expect(recovery.phase).toBe('custom-configuring')
  expect(dialog.querySelector('p').textContent).toBe('Preparing game options…')
  const keydown = new KeyboardEvent('keydown', { key: 'a', bubbles: true })
  const stop = vi.spyOn(keydown, 'stopPropagation')
  dialog.dispatchEvent(keydown)
  expect(stop).toHaveBeenCalled()
  const reached = vi.fn()
  document.addEventListener('keydown', reached)
  dialog.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
  )
  dialog.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'b', bubbles: true }),
  )
  document.removeEventListener('keydown', reached)
  expect(reached.mock.calls.map(([event]) => event.key)).not.toContain('b')
  const cancel = new Event('cancel', { cancelable: true })
  dialog.dispatchEvent(cancel)
  expect(cancel.defaultPrevented).toBe(true)
  expect(recovery.phase).toBe('returning')
  expect(dialog.querySelector('p').textContent).toBe(
    'Returning to the main menu…',
  )
  expect(dialog.querySelector('button')).toBeNull()
  expect(button.isConnected).toBe(false)
  emitState(win, { mode: 'lobby' })
  emitState(win, { mode: 'menu' })
  expect(recovery.phase).toBe('dismissed')
})

it.each([
  {
    language: 'fr',
    heading: 'Reprise de ta partie',
    loading: 'Chargement de la dernière sauvegarde…',
    timeout: 'La reprise prend trop de temps.',
    reload: 'Recharger le jeu et revenir au menu',
  },
  {
    language: 'en',
    heading: 'Resume your game',
    loading: 'Loading your latest save…',
    timeout: 'Resuming the game is taking too long.',
    reload: 'Reload and return to menu',
  },
])(
  'loads a save and displays a restart after a timeout in $language',
  (scenario) => {
    stubDialog()
    localeSession.language = scenario.language
    let now = 0
    vi.spyOn(Date, 'now').mockImplementation(() => now)
    const win = fakeWindow('https://game.test/', {
      Module: { FS: fakeFs({ 'a.vsgm1': { size: 2, mtime: 3 } }) },
    })
    const { recovery } = installSessionRecovery({ win, doc: document })
    const dialog = document.querySelector('dialog.session-recovery')
    expect(dialog.querySelector('h2').textContent).toBe(scenario.heading)
    const state = (extra) => ({
      mode: 'load',
      lobbyReady: true,
      maps: [{ index: 0, name: 'a.vsgm1', scenario: 'Les îles' }],
      ...extra,
    })
    emitState(win, { mode: 'menu' })
    emitState(win, state())
    emitState(win, state({ selectedIndex: 0 }))
    expect(dialog.querySelector('p').textContent).toBe('Les îles')
    now = 2000
    emitState(win, state({ selectedIndex: 0 }))
    expect(recovery.phase).toBe('starting')
    expect(dialog.querySelector('p').textContent).toBe(scenario.loading)
    now = 70000
    recovery.tick()
    expect(dialog.querySelector('p').textContent).toBe(scenario.timeout)
    expect(dialog.querySelector('button').textContent).toBe(scenario.reload)
    expect(dialog.open).toBe(true)
    recovery.dismiss()
    expect(win.location.replace).toHaveBeenCalledWith(
      'https://game.test/?skip-autoresume=1',
    )
  },
)

it('ignores invalid custom games and returns failures to the menu', () => {
  stubDialog()
  for (const value of [
    '[1,1,36,0,0]',
    '[4,5,36,0,0]',
    '[4,2,50,0,0]',
    '[4,2,36]',
    '{bad',
    '[4,2,36,1.5,0]',
  ]) {
    const win = fakeWindow(
      `https://game.test/?custom-game=${encodeURIComponent(value)}`,
    )
    installSessionRecovery({ win, doc: document })
    expect(win.history.replaceState).not.toHaveBeenCalled()
  }
  const win = fakeWindow('https://game.test/')
  const onMenu = vi.fn()
  win.addEventListener('goonk-state', onMenu)
  const { recovery } = installSessionRecovery({ win, doc: document })
  emitState(win, { mode: 'menu' })
  expect(recovery.phase).toBe('done')
  const closed = [...document.querySelectorAll('dialog.session-recovery')].at(
    -1,
  )
  const escapes = vi.fn()
  document.addEventListener('keydown', escapes)
  closed.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
  )
  document.removeEventListener('keydown', escapes)
  expect(escapes).toHaveBeenCalledOnce()
  const failing = fakeWindow('https://game.test/', {
    Module: {
      FS: {
        readdir: () => ['x.vsgm1'],
        stat: () => ({ size: 1, mtime: 1 }),
      },
    },
  })
  const failingListener = vi.fn()
  failing.addEventListener('goonk-state', failingListener)
  const installed = installSessionRecovery({ win: failing, doc: document })
  emitState(failing, { mode: 'menu' })
  emitState(failing, { mode: 'load', lobbyReady: true })
  expect(installed.recovery.phase).toBe('failed')
  emitState(failing, { mode: 'menu' })
  const button = [...document.querySelectorAll('dialog.session-recovery')]
    .at(-1)
    .querySelector('button')
  button.click()
  expect(installed.recovery.phase).toBe('dismissed')
  expect(failingListener.mock.calls.at(-1)[0].detail).toEqual({
    mode: 'menu',
  })
  expect(failingListener).toHaveBeenCalledTimes(3)
})
