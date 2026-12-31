import type { SpawnSyncReturns } from 'node:child_process'
export type CaptureProcess = (command: string) => {
  readonly stderr: string | Buffer
  readonly status?: SpawnSyncReturns<string>['status']
  readonly signal?: string | null
  readonly error?: Error
}
