import type {} from 'node:assert'

declare module 'assert' {
  function throws(block: () => unknown, error: undefined, message: string): void
}
