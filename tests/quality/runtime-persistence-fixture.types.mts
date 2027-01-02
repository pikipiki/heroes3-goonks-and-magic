import type { Mock } from 'vitest'

export type SaveHooks = { save: () => void; finish: () => void }
export type Finish = (error?: unknown, value?: unknown) => void
export interface Mount {
  opts: { root: string; folder?: string }
}

interface SaveFiles {
  lookupPath: Mock<() => { node: { mount?: Mount } }>
  syncfs: Mock<(populate: boolean, finish: Finish) => void>
  readdir: Mock<() => string[]>
  unlink: Mock<(path: string) => void>
  readFile: Mock<(path: string) => Uint8Array>
}

interface StorageWorker {
  loadLocalEntry: Mock<(path: string, finish: Finish) => void>
  storeRemoteEntry: Mock<
    (mount: unknown, path: string, save: unknown, finish: Finish) => void
  >
  removeRemoteEntry: Mock<
    (mount: unknown, path: string, finish: Finish) => void
  >
  callWorker: Mock<(action: string, payload: unknown, finish: Finish) => void>
}

export interface StorageModule {
  FS: SaveFiles
  OPFS: StorageWorker
  goonkTemporaryStorage?: boolean
  _malloc: Mock<(size: number) => number>
  HEAPU8: Uint8Array
  fsUpdate?: Mock<
    (name: number, address: number, size: number) => Promise<void>
  >
  persistLocalSave?: (path: string) => Promise<void>
}

export interface MountedStorage {
  mount: Mount
  entry: { contents: Uint8Array }
  filesystem: SaveFiles
  worker: StorageWorker
  module: StorageModule
}

export type OptionalWorker = Omit<MountedStorage, 'module'> & {
  module: Omit<StorageModule, 'OPFS'> & Partial<Pick<StorageModule, 'OPFS'>>
}

interface SaveLabel {
  replaceChildren: Mock<(message: string) => void>
}

export interface SaveToast {
  classList: {
    add: Mock<(...classes: string[]) => void>
    remove: Mock<(...classes: string[]) => void>
  }
  querySelector: Mock<() => SaveLabel>
  getAnimations: Mock<() => { finished: Promise<void> }[]>
}

export type SaveWindow = EventTarget & Pick<Window, 'goonkRuntimeStats'>
export interface SaveSession {
  module: StorageModule & Required<Pick<StorageModule, 'persistLocalSave'>>
  filesystem: SaveFiles
  events: unknown[]
  browser: EventTarget & Required<Pick<Window, 'goonkRuntimeStats'>>
  toast: SaveToast | null
  label: SaveLabel
  getItem: Mock<() => string | null>
}
