import type { OpfsReadResult } from '../vcmi-wasm/lib/html5/opfs-bridge.types.mts'

interface FixtureFileSystem {
  stat: (pathname: string) => { mode: number; mtime: Date }
  mkdirTree: (pathname: string, mode?: number) => void
  writeFile: (pathname: string, contents: Uint8Array<ArrayBufferLike>) => void
}

interface FixtureMount {
  mountpoint: string
  opts: { root: string; folder?: string }
}

interface FixtureEntry {
  timestamp: Date
  isDir?: boolean
}

export interface FixtureSnapshot {
  type: 'local' | 'remote'
  entries: Record<string, FixtureEntry>
}

export interface FixtureRetryResult {
  initialError: string | undefined
  started: boolean
  retryError?: string
  bytes?: number[]
}

type FixtureCompletion = (error?: Error) => void

interface FixtureOpfs {
  syncFsIgnore: ((...args: unknown[]) => boolean) | null
  syncFsOnProgress: ((...args: unknown[]) => void) | null
  mount: (mount: FixtureMount) => unknown
  syncfs: (
    mount: FixtureMount,
    populate: boolean,
    callback: FixtureCompletion,
  ) => void
  reconcile: (
    mount: FixtureMount,
    source: FixtureSnapshot,
    destination: FixtureSnapshot,
    callback: FixtureCompletion,
  ) => void
  callWorker: (
    operation: string,
    payload: object,
    callback: (error?: Error, result?: unknown) => void,
  ) => void
  opfsList: (root: string) => Promise<Record<string, FixtureEntry>>
  opfsRead: (
    root: string,
    pathname: string,
    offset: number,
    length: number,
  ) => Promise<OpfsReadResult>
  opfsWrite: (
    root: string,
    pathname: string,
    offset: number,
    contents: Uint8Array<ArrayBufferLike>,
    fileSize: number,
  ) => Promise<unknown>
  opfsUnlink: (root: string, paths: readonly string[]) => Promise<unknown>
  opfsFlush: (root: string) => Promise<unknown>
}

declare global {
  interface Window {
    OPFS?: FixtureOpfs
    FS: FixtureFileSystem
    resetFakeFs: () => void
    fixtureRemoveEntry?: FileSystemDirectoryHandle['removeEntry']
  }
}
