import { symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { checkout, cli, copy, fixture } from './wave3-fixture.mts'

const target = 'tests/quality/git-quality.mjs'
const entry = 'tests/quality/native-fixtures/git-quality-contract.mjs'
const additional = [
  entry,
  'tests/quality/no-set-timeout.mts',
  'tests/quality/no-fixed-test-wait.mjs',
  'tests/quality/restrict-identifier.mts',
]

test('Git quality ratchet on an isolated Git repository and real ESLint diagnostics', () => {
  fixture((root: string) => {
    for (const path of [target, ...additional]) copy(root, path)

    symlinkSync(
      join(checkout, 'tests/quality/node_modules'),
      join(root, 'node_modules'),
      'dir',
    )

    const result = cli(
      root,
      target,
      [],
      join(root, entry),
      join(root, target),
      additional,
    )

    expect(result.status, result.stderr || result.stdout).toBe(0)
    expect(result.stdout).toContain('# pass 1')
  })
})
