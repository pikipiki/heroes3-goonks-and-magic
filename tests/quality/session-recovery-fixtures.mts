import { expect, vi } from 'vitest'
import { createSessionRecovery } from '../../web/session-recovery.mjs'
import { localeSession } from '../../web/locale-state.mjs'

import type {
  NativeState,
  RecoveryInfo,
  RecoveryOptions,
} from '../../src/browser/recovery-progress.mts'
import type { SaveFiles } from '../../src/browser/recovery-saves.mts'
import type {
  RecoveryFileFixture,
  RecoveryWindowFixture,
  SessionRecoveryFixture,
} from './session-recovery-fixtures.types.mts'

export const SAVE_ROOT = '/home/web_user/.local/share/vcmi/Saves'

export function resetRecoveryTest(): void {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.resetModules()
  for (const dialog of document.querySelectorAll('dialog')) dialog.remove()
  localeSession.language = 'en'
}

export function fakeFs(
  entries: Readonly<Record<string, ReturnType<SaveFiles['stat']> | Error>>,
): RecoveryFileFixture {
  return {
    readdir(root: string): string[] {
      expect(root).toBe(SAVE_ROOT)
      return Object.keys(entries)
    },
    stat(path: string): ReturnType<SaveFiles['stat']> | undefined {
      const name = path.slice(SAVE_ROOT.length + 1)
      const stat = entries[name]
      if (stat instanceof Error) throw stat
      return stat
    },
  }
}

export function recoveryWith(
  options: Partial<RecoveryOptions> = {},
): SessionRecoveryFixture {
  let now = 1000
  const command = vi.fn<RecoveryOptions['command']>()
  const onStatus = vi.fn<(recovery: RecoveryInfo) => void>()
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
    advance(elapsed: number): void {
      now += elapsed
    },
    last: () => onStatus.mock.lastCall?.[0],
  }
}

export const loadState = (extra: NativeState = {}): NativeState => ({
  mode: 'load',
  lobbyReady: true,
  maps: [
    { index: 3, file: 'Saves\\Other.vsgm1' },
    { index: 7, name: 'Saves/Quest.vsgm1', scenario: 'quest map' },
  ],
  ...extra,
})

export function fakeWindow(
  href: string,
  extra: Partial<RecoveryWindowFixture> & Record<string, unknown> = {},
): RecoveryWindowFixture {
  const target = new EventTarget()
  const win = {
    location: { href, replace: vi.fn<(next: string) => void>() },
    history: {
      replaceState: vi.fn(
        (state: unknown, title: string, next: string): string =>
          (win.location.href = next),
      ),
    },
    addEventListener: target.addEventListener.bind(target),
    dispatchEvent: target.dispatchEvent.bind(target),
    setInterval: vi.fn(() => 42),
    clearInterval: vi.fn<(timer: number) => void>(),
    ...extra,
  }
  return win
}

export function emitState(
  win: Pick<EventTarget, 'dispatchEvent'>,
  detail: unknown,
): void {
  win.dispatchEvent(new CustomEvent('goonk-state', { detail }))
}

export function stubDialog(): void {
  HTMLDialogElement.prototype.showModal ??= function showModal() {
    this.open = true
  }
  HTMLDialogElement.prototype.close ??= function close() {
    this.open = false
  }
}
