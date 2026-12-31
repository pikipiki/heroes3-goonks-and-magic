import type { OfflineRelease } from '../src/worker/site.types.mts'

export function bundleOfflineWorker(source: string): string
export function stampOfflineWorker(
  worker: string,
  release: OfflineRelease | null,
): string
