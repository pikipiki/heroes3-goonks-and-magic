import { vi } from 'vitest'
import { installRuntimeScheduling } from '../../web/runtime-scheduling.mjs'

import type {
  Finish,
  Mount,
  MountedStorage,
  SaveHooks,
  SaveSession,
  SaveToast,
  SaveWindow,
  StorageModule,
} from './runtime-persistence-fixture.types.mts'

export const STORAGE_ROOT = '/home/web_user/.local/share/vcmi'
export const SAVE_DIRECTORY = STORAGE_ROOT + '/Saves'
const SOLO_SAVE_NAME = 'Goonk-auto.vsgm1'
export const SOLO_SAVE_PATH = SAVE_DIRECTORY + '/' + SOLO_SAVE_NAME

const SAVE_BYTES = [5, 6, 7]
const ENGINE_BYTES = Uint8Array.of(
  0,
  97,
  115,
  109,
  1,
  0,
  0,
  0,
  1,
  4,
  1,
  96,
  0,
  0,
  2,
  25,
  2,
  3,
  101,
  110,
  118,
  4,
  115,
  97,
  118,
  101,
  0,
  0,
  3,
  101,
  110,
  118,
  6,
  102,
  105,
  110,
  105,
  115,
  104,
  0,
  0,
  3,
  2,
  1,
  0,
  7,
  7,
  1,
  3,
  114,
  117,
  110,
  0,
  2,
  10,
  10,
  1,
  8,
  0,
  16,
  0,
  16,
  0,
  16,
  1,
  11,
)

export function mountedStorage(): MountedStorage {
  const mount: Mount = { opts: { root: STORAGE_ROOT } }
  const entry = { contents: new Uint8Array(SAVE_BYTES) }
  const filesystem: StorageModule['FS'] = {
    lookupPath: vi.fn<() => { node: { mount?: Mount } }>(() => ({
      node: { mount },
    })),
    syncfs: vi.fn((populate: boolean, finish: Finish) => finish(null)),
    readdir: vi.fn(() => [
      'Manual.vsgm1',
      SOLO_SAVE_NAME,
      'Goonk-online-auto.vsgm1',
    ]),
    unlink: vi.fn(),
    readFile: vi.fn(),
  }
  const worker: StorageModule['OPFS'] = {
    loadLocalEntry: vi.fn((path: string, finish: Finish) =>
      finish(null, entry),
    ),
    storeRemoteEntry: vi.fn(
      (mountPoint: unknown, path: string, save: unknown, finish: Finish) =>
        finish(null),
    ),
    removeRemoteEntry: vi.fn(
      (mountPoint: unknown, path: string, finish: Finish) => finish(null),
    ),
    callWorker: vi.fn((action: string, payload: unknown, finish: Finish) =>
      finish(null),
    ),
  }
  const module: StorageModule = {
    FS: filesystem,
    OPFS: worker,
    _malloc: vi.fn(),
    HEAPU8: new Uint8Array(),
  }

  return { mount, entry, filesystem, worker, module }
}

function runnable(
  engine: WebAssembly.Exports,
): engine is WebAssembly.Exports & { run: () => void } {
  return typeof engine.run === 'function'
}

export async function engineSavingTwice(
  hooks: SaveHooks,
): Promise<{ run: () => void }> {
  const { instance } = await WebAssembly.instantiate(ENGINE_BYTES, {
    env: hooks,
  })
  const engine = instance.exports
  if (!runnable(engine)) {
    throw new Error('Missing engine export')
  }

  return engine
}

export function persistenceSession(): SaveSession & { toast: SaveToast }
export function persistenceSession(toastAvailable: false): SaveSession
export function persistenceSession(toastAvailable = true): SaveSession {
  const { module, filesystem } = mountedStorage()
  const events: unknown[] = []
  const browser: SaveWindow = new EventTarget()
  browser.addEventListener('goonk-save-persisted', (event) =>
    events.push(saveDetail(event)),
  )
  const label = { replaceChildren: vi.fn<(message: string) => void>() }
  const toast: SaveToast | null = toastAvailable
    ? {
        classList: { add: vi.fn(), remove: vi.fn() },
        querySelector: vi.fn(() => label),
        getAnimations: vi.fn<() => { finished: Promise<void> }[]>(() => []),
      }
    : null
  const getItem = vi.fn<() => string | null>(() => null)
  vi.stubGlobal('localStorage', { getItem })
  vi.stubGlobal('window', browser)

  function querySelector(): SaveToast | null {
    return toast
  }

  vi.stubGlobal('document', { querySelector })
  installRuntimeScheduling(module)
  if (!installed(module)) {
    throw new Error('Missing save callback')
  }

  if (!measured(browser)) {
    throw new Error('Missing save stats')
  }

  return { module, filesystem, events, browser, toast, label, getItem }
}

function installed(module: StorageModule): module is SaveSession['module'] {
  return typeof module.persistLocalSave === 'function'
}

function measured(browser: SaveWindow): browser is SaveSession['browser'] {
  return browser.goonkRuntimeStats !== undefined
}

export function saveDetail(event: Event): unknown {
  if (!('detail' in event)) {
    throw new Error('Missing save event detail')
  }

  return event.detail
}
