import { symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { checkout, cli, copy, fixture } from './wave3-fixture.mjs'

const target = 'tests/quality/git-quality.mjs'
const entry = 'tests/quality/native-fixtures/git-quality-contract.mjs'
const additional = [
  entry,
  'tests/quality/no-set-timeout.mjs',
  'tests/quality/no-fixed-test-wait.mjs',
  'tests/quality/restrict-identifier.mjs',
]

test('Git quality ratchet on an isolated Git repository and real ESLint diagnostics', (): void => {
  fixture((root: string): void => {
    for (const path of [target, ...additional]) copy(root, path)

    symlinkSync(
      join(checkout, 'tests/quality/node_modules'),
      join(root, 'node_modules'),
      'dir',
    )

    const result: { status: number | null; stderr: string; stdout: string } =
      cli(root, target, [], join(root, entry), join(root, target), additional)

    expect(result.status, result.stderr || result.stdout).toBe(0)
    expect(result.stdout).toContain('# pass 1')
  })
})
