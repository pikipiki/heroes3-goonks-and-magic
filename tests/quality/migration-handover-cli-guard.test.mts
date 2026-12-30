import { runInNewContext } from 'node:vm'

import { afterEach, expect, it, vi } from 'vitest'

const INITIAL_EXIT_CODE = process.exitCode

function throwMalformedGitFailure(): void {
  runInNewContext('throw Object.create(null)')
}

afterEach(() => {
  process.exitCode = INITIAL_EXIT_CODE
  vi.doUnmock('node:child_process')
  vi.resetModules()
})

it('rejects a non-Error failure from Git during the handover check', async () => {
  vi.doMock('node:child_process', () => ({
    execFileSync: throwMalformedGitFailure,
  }))

  await expect(
    import('../../scripts/check-migration-handover.mts'),
  ).rejects.toThrow('Invalid migration handover failure')
})
