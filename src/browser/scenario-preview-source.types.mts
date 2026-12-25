import type { StateSource } from './engine/state-store.types.mjs'
import type { PreviewOptions } from './scenario-preview.mjs'

export type PreviewStatus = 'missing' | 'ready' | 'waiting'

export interface PreviewState {
  readonly status: PreviewStatus
  readonly source?: string
}

export type PreviewSource = StateSource<PreviewState>

export type PreviewLibrary = (
  path: string,
  options?: PreviewOptions,
) => PreviewSource
