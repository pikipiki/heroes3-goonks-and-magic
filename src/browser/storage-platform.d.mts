export type ReadableStorage = Pick<Storage, 'getItem'>
export type WritableStorage = Pick<Storage, 'setItem'>
export type ClearableStorage = Pick<Storage, 'removeItem'>

export interface PreferenceReader {
  getItem(preferenceKey: string): unknown
}

export type PreferenceStorage = PreferenceReader & WritableStorage

export interface DeviceNavigator {
  readonly userAgent?: string
  readonly userAgentData?: { readonly mobile?: boolean }
}

export interface ManifestFile {
  readonly path: string
  readonly hash?: string
  readonly size?: number
}

export interface StoredEntry {
  readonly isDir?: boolean
  readonly length?: number
}

export type StoredEntries = Readonly<Record<string, StoredEntry>>

export interface PersistentFiles {
  readonly list: (root: string) => Promise<StoredEntries>
  readonly unlink: (root: string, path: string) => Promise<unknown>
  readonly flush: (root: string) => Promise<unknown>
}

export interface RemovalProgress {
  readonly removedBytes: number
  readonly count: number
  readonly total: number
}

export interface RemovalOptions {
  readonly opfs: PersistentFiles
  readonly storage: ClearableStorage
  readonly onProgress?: (progress: RemovalProgress) => void
}

export interface ShellOptions {
  readonly cacheStorage?: Pick<CacheStorage, 'keys' | 'delete'>
  readonly scope?: URL
}

export interface ShellRemovalOptions extends ShellOptions {
  readonly serviceWorker?: {
    readonly getRegistration: (
      scope: string,
    ) => Promise<
      Pick<ServiceWorkerRegistration, 'scope' | 'unregister'> | undefined
    >
  }
}

export interface GameTab {
  readonly localStorage?: ReadableStorage
  readonly location: { readonly reload: () => void }
  readonly addEventListener: (
    name: 'pagehide' | 'pageshow',
    listener: (event: { readonly persisted: boolean }) => void,
  ) => void
}

export interface HoldOptions {
  readonly locks?: Pick<LockManager, 'request'>
  readonly target?: GameTab
}
