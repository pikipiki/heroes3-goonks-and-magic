import type { StateSource } from './engine/state-store.types.mjs'
import type { storageSummary } from './game-storage.mjs'

export type StorageMeasure = ReturnType<typeof storageSummary>

export type StorageNotice =
  | { readonly kind: 'clearing' | 'none' | 'temporary' | 'unavailable' }
  | {
      readonly kind: 'progress'
      readonly count: number
      readonly total: number
    }
  | { readonly kind: 'cleared'; readonly bytes: number }
  | { readonly kind: 'refused'; readonly reason: string }

export interface StorageCleanupState {
  readonly measure: StorageMeasure | null
  readonly step: 'clearing' | 'confirming' | 'waiting'
  readonly canClear: boolean
  readonly cancelled: boolean
  readonly notice: StorageNotice
}

export interface StorageCleanupActions {
  readonly requestClear: () => void
  readonly cancel: () => void
  readonly clear: () => void
}

export interface StorageServices {
  readonly state: StateSource<StorageCleanupState>
  readonly actions: StorageCleanupActions
  readonly hostname: string
}

export interface StorageCleanup {
  readonly state: StateSource<StorageCleanupState>
  readonly actions: StorageCleanupActions
  readonly refresh: () => Promise<void>
}
