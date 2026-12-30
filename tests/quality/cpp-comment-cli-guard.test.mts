import { runInNewContext } from 'node:vm'

import { afterEach, expect, it, vi } from 'vitest'

const INITIAL_EXIT_CODE = process.exitCode

function virtualGitOutput(): string {
  return '/cpp-comment-fixture'
}

function absentBaseline(): boolean {
  return false
}

function emptyInventory(): { total: number } {
  return { total: 0 }
}

function throwMalformedReport(): void {
  runInNewContext('throw Object.create(null)')
}

afterEach(() => {
  process.exitCode = INITIAL_EXIT_CODE
  vi.doUnmock('node:child_process')
  vi.doUnmock('node:fs')
  vi.doUnmock('../../scripts/cpp-comment-ratchet.mjs')
  vi.resetModules()
})

it('rejects a non-Error failure from the C++ comment report', async () => {
  vi.doMock('node:child_process', () => ({
    execFileSync: virtualGitOutput,
  }))
  vi.doMock('node:fs', () => ({
    default: { existsSync: absentBaseline },
  }))
  vi.doMock('../../scripts/cpp-comment-ratchet.mjs', () => ({
    cppCommentBaselinePath: 'comment-baseline.json',
    inventoryCppComments: emptyInventory,
    runCppCommentRatchet: throwMalformedReport,
  }))

  await expect(import('../../scripts/check-cpp-comments.mts')).rejects.toThrow(
    'Invalid C++ comment report',
  )
})
