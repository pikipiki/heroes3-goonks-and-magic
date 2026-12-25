import { execFileSync } from 'node:child_process'
import { beforeEach, expect, it, vi } from 'vitest'
import { readBrowserModuleFromRevision } from '../../work/browser-tests/git-browser-reference.mts'

vi.mock('node:child_process', () => ({ execFileSync: vi.fn() }))

const EXEC_GIT = vi.mocked(execFileSync)
const REVISION = 'sample-reference'
const MODULE_NAME = 'web/screen.mjs'
const MODULE_BYTES = Buffer.from('export {}\n')
const GIT_OPTIONS = { stdio: ['ignore', 'pipe', 'pipe'] }

beforeEach(() => {
  EXEC_GIT.mockReset()
})

it('reads the module at its logical path in an older Git revision', () => {
  EXEC_GIT.mockReturnValueOnce(MODULE_BYTES)

  const result = readBrowserModuleFromRevision(REVISION, MODULE_NAME)

  expect(result).toBe(MODULE_BYTES)
  expect(EXEC_GIT).toHaveBeenCalledExactlyOnceWith(
    'git',
    ['show', REVISION + ':' + MODULE_NAME],
    GIT_OPTIONS,
  )
})

it('reads a relocated module at the generated path in the same revision', () => {
  EXEC_GIT.mockImplementationOnce(() => {
    throw Error('missing logical path')
  }).mockReturnValueOnce(MODULE_BYTES)

  const result = readBrowserModuleFromRevision(REVISION, MODULE_NAME)

  expect(result).toBe(MODULE_BYTES)
  expect(EXEC_GIT).toHaveBeenNthCalledWith(
    1,
    'git',
    ['show', REVISION + ':' + MODULE_NAME],
    GIT_OPTIONS,
  )
  expect(EXEC_GIT).toHaveBeenNthCalledWith(
    2,
    'git',
    ['show', REVISION + ':generated/' + MODULE_NAME],
    GIT_OPTIONS,
  )
})

it.each(['web/theme.css', 'scripts/unrelated.mjs'])(
  'propagates a missing path outside the generated web module scope (%s)',
  (logicalName) => {
    const missing = Error('missing exact path')

    EXEC_GIT.mockImplementationOnce(() => {
      throw missing
    })

    expect(() => readBrowserModuleFromRevision(REVISION, logicalName)).toThrow(
      missing,
    )
    expect(EXEC_GIT).toHaveBeenCalledTimes(1)
  },
)
