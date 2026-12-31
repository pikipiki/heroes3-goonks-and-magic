import type * as filesystem from 'node:fs'

declare module 'fs' {
  interface StatSyncFn {
    bind(this: StatSyncFn, receiver: typeof filesystem): StatSyncFn
  }
}
