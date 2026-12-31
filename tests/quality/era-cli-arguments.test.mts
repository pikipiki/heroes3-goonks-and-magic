import { afterEach, expect, test, vi } from 'vitest'

const ORIGINAL_ARGUMENTS = process.argv
const CLI_PATH = 'scripts/era-bridge/cli.mts'
const AUDIT_ERROR = 'Missing audit path'
const SOURCE_ERROR = 'Missing source or target'
const POLICY_ERROR = 'Missing policy path'

afterEach(() => {
  process.argv = ORIGINAL_ARGUMENTS
  vi.resetModules()
})

test.each([
  {
    command: 'audit',
    values: ['source', 'report'],
    offset: 0,
    message: AUDIT_ERROR,
  },
  {
    command: 'audit',
    values: ['source', 'report'],
    offset: 1,
    message: AUDIT_ERROR,
  },
  {
    command: 'regeneration',
    values: ['source', 'target', 'policy'],
    offset: 0,
    message: SOURCE_ERROR,
  },
  {
    command: 'regeneration',
    values: ['source', 'target', 'policy'],
    offset: 1,
    message: SOURCE_ERROR,
  },
  {
    command: 'regeneration',
    values: ['source', 'target', 'policy'],
    offset: 2,
    message: POLICY_ERROR,
  },
])(
  'rejects a missing $command argument at index $offset',
  async ({ command, values, offset, message }) => {
    const sparse = values.slice()

    Reflect.deleteProperty(sparse, offset)
    process.argv = [process.execPath, CLI_PATH, command, ...sparse]

    await expect(import('../../scripts/era-bridge/cli.mts')).rejects.toThrow(
      message,
    )
  },
)
