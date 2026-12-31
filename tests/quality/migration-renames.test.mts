import { expect, test } from 'vitest'

import { verifiedMigrationRenames } from './migration-renames.mts'
import { fixture, git, put } from './wave3-fixture.mts'

const SOURCE = 'tests/example.test.mjs'
const TARGET = 'tests/example.test.mts'
const INVENTORY = 'docs/typescript-migration/inventory-current.json'
const BASELINE = 'docs/typescript-migration/inventory-baseline.csv'
const ORIGINAL = 'export const value = 5'
const CONVERTED = 'export const value: number = 5'
const DIFFERENT = 'export const value: number = 6'

function prepare(root: string): string {
  git(root, 'init', '-q')
  put(root, SOURCE, ORIGINAL)
  put(root, INVENTORY, '{}')
  put(
    root,
    BASELINE,
    'path,extension,area,sha256,bytes,disposition\n' +
      SOURCE +
      ',.mjs,tests,,22,active_test\n',
  )
  git(root, 'add', '--all')
  git(root, 'commit', '--no-gpg-sign', '-qm', 'reference')

  const revision = git(root, 'rev-parse', 'HEAD')

  git(root, 'mv', SOURCE, TARGET)
  put(root, TARGET, CONVERTED)
  git(root, 'add', TARGET)

  return revision
}

test('rechecks the index and working tree when their converted sources diverge', () => {
  fixture((root) => {
    const revision = prepare(root)
    const expected = new Map([[TARGET, SOURCE]])

    expect(verifiedMigrationRenames(revision, true, root)).toEqual(expected)
    expect(verifiedMigrationRenames(revision, false, root)).toEqual(expected)

    put(root, TARGET, DIFFERENT)

    expect(verifiedMigrationRenames(revision, false, root)).toEqual(new Map())
    expect(verifiedMigrationRenames(revision, true, root)).toEqual(expected)

    git(root, 'add', TARGET)

    expect(verifiedMigrationRenames(revision, true, root)).toEqual(new Map())

    put(root, TARGET, CONVERTED)

    expect(verifiedMigrationRenames('HEAD', false, root)).toEqual(expected)
  })
})

test('validates the inventory again even when the file contents have not changed', () => {
  fixture((root) => {
    const revision = prepare(root)
    const invalid = { role: 'active_test', guardedReplay: false }

    expect(verifiedMigrationRenames(revision, false, root).get(TARGET)).toBe(
      SOURCE,
    )

    put(root, INVENTORY, JSON.stringify({ [TARGET]: invalid }))

    expect(() => verifiedMigrationRenames(revision, false, root)).toThrow()
  })
})
