import type { StoredEntries } from './storage-platform.mjs'

export type StorageMeasure =
  | { readonly phase: 'failed' | 'measuring' }
  | {
      readonly phase: 'measured'
      readonly gameBytes: number
      readonly saveBytes: number
      readonly saveFiles: number
    }

export type ListFiles = (root: string) => Promise<StoredEntries>
