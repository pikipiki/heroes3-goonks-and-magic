import type { SpawnSyncOptionsWithStringEncoding } from 'node:child_process'

export type BrowserRetrySpawn = (
  executable: string,
  argumentsList: readonly string[],
  options: SpawnSyncOptionsWithStringEncoding,
) => { readonly stderr?: string | undefined; readonly status: number | null }
