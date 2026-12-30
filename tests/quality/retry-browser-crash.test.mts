import { fileURLToPath } from 'node:url'
import { expect, test, vi } from 'vitest'
import {
  browserScript,
  runWithBrowserRetry,
} from '../../work/browser-tests/retry-browser-crash.mts'

import type { BrowserRetrySpawn } from '../../work/browser-tests/retry-browser-crash.types.mts'

const crash = {
  status: 1,
  stderr:
    '[cause]: locator.evaluateAll: Target page, context or browser has been closed\n',
}

test('uses the migrated TypeScript path when an old shell entry point remains', () => {
  const typed = fileURLToPath(
    new URL('../../work/browser-tests/home-menu-actions.mts', import.meta.url),
  )
  const legacy = typed.replace(/\.mts$/u, '.mjs')
  const existing = fileURLToPath(
    new URL(
      '../../work/browser-tests/retry-browser-crash.mts',
      import.meta.url,
    ),
  )
  const spawn = vi.fn<BrowserRetrySpawn>(() => ({ status: 0 }))

  runWithBrowserRetry(legacy, [], spawn)

  if (spawn.mock.calls[0] === undefined) {
    throw new Error('Missing browser invocation')
  }

  expect(spawn.mock.calls[0][1]).toEqual([typed])
  expect(browserScript(typed)).toBe(typed)
  expect(browserScript(existing)).toBe(existing)
})

test('runs a passing browser test once', () => {
  const spawn = vi.fn<BrowserRetrySpawn>(() => ({ status: 0, stderr: '' }))

  const previous = process.env.NODE_OPTIONS

  vi.stubEnv('NODE_OPTIONS', '--no-warnings')

  try {
    expect(runWithBrowserRetry('test.mjs', ['--flag'], spawn)).toBe(0)
    expect(spawn).toHaveBeenCalledOnce()

    if (spawn.mock.calls[0] === undefined) {
      throw new Error('Missing browser invocation')
    }

    expect(spawn.mock.calls[0][1]).toEqual(['test.mjs', '--flag'])

    if (spawn.mock.calls[0][2].env === undefined) {
      throw new Error('Missing browser environment')
    }

    expect(spawn.mock.calls[0][2].env.NODE_OPTIONS).toMatch(
      /^--no-warnings --import=file:.*register-migrated-fixtures\.mts$/u,
    )
  } finally {
    vi.stubEnv('NODE_OPTIONS', previous)
  }
})

test('runs the test a second time only after a browser crash', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const write = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
  const recovered = vi.fn()

  recovered.mockReturnValueOnce(crash).mockReturnValueOnce({ status: 0 })

  expect(runWithBrowserRetry('test.mjs', [], recovered)).toBe(0)
  expect(recovered).toHaveBeenCalledTimes(2)
  expect(warn).toHaveBeenCalledWith(
    '::warning::The browser closed during test.mjs. Running it once more.',
  )

  const twice = vi.fn(() => crash)

  expect(runWithBrowserRetry('test.mjs', [], twice)).toBe(1)
  expect(twice).toHaveBeenCalledTimes(2)

  const assertion = vi.fn<BrowserRetrySpawn>(() => ({
    status: 1,
    stderr: 'AssertionError',
  }))

  expect(runWithBrowserRetry('test.mjs', [], assertion)).toBe(1)
  expect(assertion).toHaveBeenCalledOnce()

  const killed = vi.fn<BrowserRetrySpawn>(() => ({ status: null, stderr: '' }))

  expect(runWithBrowserRetry('test.mjs', undefined, killed)).toBe(1)

  warn.mockRestore()
  write.mockRestore()
})

test('a direct CLI launch forwards the script, arguments and exit status', async () => {
  const script = fileURLToPath(
    new URL(
      '../../work/browser-tests/retry-browser-crash.mts',
      import.meta.url,
    ),
  )
  const savedArguments = process.argv
  const savedExitCode = process.exitCode
  const spawnSync = vi.fn<BrowserRetrySpawn>(() => ({ status: 7 }))

  vi.doMock('node:child_process', () => ({ spawnSync }))
  vi.resetModules()
  process.argv = [process.execPath, script, 'test.mjs', '--flag']

  try {
    await import('../../work/browser-tests/retry-browser-crash.mts')

    if (spawnSync.mock.calls[0] === undefined) {
      throw new Error('Missing browser invocation')
    }

    expect(spawnSync.mock.calls[0][1]).toEqual(['test.mjs', '--flag'])
    expect(process.exitCode).toBe(7)
  } finally {
    process.argv = savedArguments
    process.exitCode = savedExitCode
    vi.doUnmock('node:child_process')
    vi.resetModules()
  }
})
