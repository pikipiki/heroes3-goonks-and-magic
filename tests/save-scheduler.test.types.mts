import type { persistSaveFiles } from '../src/browser/runtime-scheduling.mts'

export type SaveStorage = Parameters<typeof persistSaveFiles>[0]

export interface DeferredFlush {
  readonly promise: Promise<void>
  readonly resolve: () => void
  readonly reject: (reason: unknown) => void
}
