import type { batchGameMount } from '../src/browser/game-mount.mts'

type FileSystem = Parameters<typeof batchGameMount>[0]
export type Mount = Parameters<FileSystem['getRemoteSet']>[0]
export type Listing = NonNullable<
  Parameters<Parameters<FileSystem['getRemoteSet']>[1]>[1]
>

export interface LoadedEntry {
  path?: string
  blob?: Blob
  fallback?: boolean
  length?: number
}

type Reply<Value> = (error: null, value: Value) => void
export type WorkerRequest =
  | [
      'list',
      { root: string; retainFileHandles: boolean },
      Reply<Record<string, LoadedEntry>>,
    ]
  | [
      'mount-files',
      { root: string; files: { path: string; lazy: boolean }[] },
      Reply<(LoadedEntry | null)[]>,
    ]
  | ['release-mount', { root: string }, Reply<Record<string, never>>]

export interface MountFixture {
  getRemoteSet: (mount: Mount, callback: Reply<Listing>) => void
  loadRemoteEntry: (
    mount: Mount,
    path: string,
    callback: Reply<LoadedEntry>,
  ) => void
  callWorker: (...request: WorkerRequest) => void
}
