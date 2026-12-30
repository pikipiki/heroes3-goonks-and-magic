import type { OpfsReadResult } from '../vcmi-wasm/lib/html5/opfs-bridge.types.mts'

interface FixtureFileSystem {
  stat: (pathname: string) => { mode: number; mtime: Date }
  mkdirTree: (pathname: string, mode?: number) => void
  writeFile: (pathname: string, contents: Uint8Array<ArrayBufferLike>) => void
}

export interface FixtureMountOptions {
  root: string
  folder?: string
}

interface FixtureMount {
  mountpoint: string
  opts: FixtureMountOptions
}

export interface AutoPersistMount extends FixtureMount {
  opts: FixtureMountOptions & { autoPersist: true }
  opfsPersistState?: number
}

interface PersistStream {
  node: PersistNode
}

interface PersistNode {
  mtime: Date
  memfs_stream_ops: { close?: (stream: PersistStream) => void }
  stream_ops: {
    close(stream: PersistStream): void
    write(
      stream: PersistStream,
      buffer: Uint8Array,
      offset: number,
      length: number,
      position: number,
      canOwn: boolean,
    ): number
  }
}

interface PersistRoot {
  node_ops: { mknod(parent: string, name: string, mode: number): PersistNode }
}

interface FixtureEntry {
  timestamp: Date
  isDir?: boolean
  length?: number
  mode?: number
  path?: string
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

type FixtureSnapshotResult = (
  ...reply:
    | [error: Error, snapshot: undefined]
    | [error: null, snapshot: FixtureSnapshot]
) => void

type FixtureCompletion = (error?: Error | null) => void

interface FixtureOpfs {
  syncFsIgnore: ((...args: unknown[]) => boolean) | null
  syncFsOnProgress:
    | ((
        progress: number,
        destination: FixtureSnapshot['type'],
        pathname: string | null,
      ) => void)
    | null
  mount(mount: AutoPersistMount): PersistRoot
  mount(mount: FixtureMount): unknown
  syncfs: (
    mount: FixtureMount,
    populate: boolean,
    callback: FixtureCompletion,
  ) => void
  getRemoteSet: (mount: FixtureMount, callback: FixtureSnapshotResult) => void
  reconcile: (
    mount: FixtureMount,
    source: FixtureSnapshot,
    destination: FixtureSnapshot,
    callback: FixtureCompletion,
  ) => void
  callWorker: (
    operation: string,
    payload: object,
    callback: (error?: Error | null, result?: unknown) => void,
  ) => void
  opfsList: (root: string) => Promise<Record<string, FixtureEntry>>
  opfsRead: (
    root: string,
    pathname: string,
    offset: number,
    length?: number,
  ) => Promise<OpfsReadResult>
  opfsWrite: (
    root: string,
    pathname: string,
    offset: number,
    contents: Uint8Array<ArrayBufferLike>,
    fileSize: number,
  ) => Promise<unknown>
  opfsUnlink: (
    root: string,
    paths: string | readonly string[],
  ) => Promise<unknown>
  opfsFlush: (root: string) => Promise<unknown>
}

export interface FixtureDirectoryMetadata {
  t: number
  m: number
  d: boolean
  l: number
}

interface FixtureContention {
  holder: Worker
  bridge: FixtureOpfs | typeof import('../vcmi-wasm/lib/html5/opfs-bridge.mts')
  root: string
  file: string
}

declare global {
  var recoveryListing: Promise<Record<string, FixtureEntry>> | undefined
  interface Window {
    OPFS?: FixtureOpfs
    FS: FixtureFileSystem
    resetFakeFs: () => void
    fixtureContention?: FixtureContention
    fixtureGetFile?: FileSystemFileHandle['getFile']
    fixtureReading?: PromiseWithResolvers<void>
    fixtureResume?: PromiseWithResolvers<void>
    fixtureRemoveEntry?: FileSystemDirectoryHandle['removeEntry']
  }
}
