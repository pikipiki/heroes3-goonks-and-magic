import { expect, vi } from 'vitest'
import { createSessionRecovery } from '../../web/session-recovery.mjs'
import { localeSession } from '../../web/locale-state.mjs'

export const SAVE_ROOT = '/home/web_user/.local/share/vcmi/Saves'

export function resetRecoveryTest() {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.resetModules()
  for (const dialog of document.querySelectorAll('dialog')) dialog.remove()
  localeSession.language = 'en'
}

export function fakeFs(entries) {
  return {
    readdir(root) {
      expect(root).toBe(SAVE_ROOT)
      return Object.keys(entries)
    },
    stat(path) {
      const name = path.slice(SAVE_ROOT.length + 1)
      const stat = entries[name]
      if (stat instanceof Error) throw stat
      return stat
    },
  }
}

export function recoveryWith(options = {}) {
  let now = 1000
  const command = vi.fn()
  const onStatus = vi.fn()
  const recovery = createSessionRecovery({
    listSaves: () => [{ name: 'goonk-online-auto' }, { name: 'quest' }],
    command,
    onStatus,
    clock: () => now,
    ...options,
  })
  return {
    recovery,
    command,
    onStatus,
    advance(elapsed) {
      now += elapsed
    },
    last: () => onStatus.mock.lastCall?.[0],
  }
}

export const loadState = (extra = {}) => ({
  mode: 'load',
  lobbyReady: true,
  maps: [
    { index: 3, file: 'Saves\\Other.vsgm1' },
    { index: 7, name: 'Saves/Quest.vsgm1', scenario: 'quest map' },
  ],
  ...extra,
})

export function fakeWindow(href, extra = {}) {
  const target = new EventTarget()
  const win = {
    location: { href, replace: vi.fn() },
    history: {
      replaceState: vi.fn((state, title, next) => (win.location.href = next)),
    },
    addEventListener: target.addEventListener.bind(target),
    dispatchEvent: target.dispatchEvent.bind(target),
    setInterval: vi.fn(() => 42),
    clearInterval: vi.fn(),
    ...extra,
  }
  return win
}

export function emitState(win, detail) {
  win.dispatchEvent(new CustomEvent('goonk-state', { detail }))
}

export function stubDialog() {
  HTMLDialogElement.prototype.showModal ??= function showModal() {
    this.open = true
  }
  HTMLDialogElement.prototype.close ??= function close() {
    this.open = false
  }
}
