import { expect, test } from 'vitest'

import { requireShellEntries } from '../../work/browser-tests/shell-entries.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const TARGET = 'work/browser-tests/shell-fixture.mts'
const IMPORT = "import { requireShellEntries } from './shell-entries.mts'\n"
const PARSED = "JSON.parse((await output.textContent()) || '[]')"
const READ = `export async function readEntries(page, label) {
  const output = page.getByLabel(label, { exact: true })
  return ${PARSED}
}`
const GUARDED =
  IMPORT + READ.replace(PARSED, 'requireShellEntries(' + PARSED + ', label)')

test('checks the output matching the requested label without copying entries', () => {
  const focus = [{ region: 'top bar', name: 'Menu', reach: 'clear' }]
  const commands = [[10, 0, 0]]

  expect(requireShellEntries(focus, 'Focus trail')).toBe(focus)
  expect(requireShellEntries(commands, 'Sent commands')).toBe(commands)
  expect(() => requireShellEntries(focus, 'Sent commands')).toThrow()
  expect(() => requireShellEntries(commands, 'Focus trail')).toThrow()
  expect(() => requireShellEntries([[]], 'Sent commands')).toThrow()
  expect(() =>
    requireShellEntries([{ ...focus[0], reach: 'other' }], 'Focus trail'),
  ).toThrow()
})

test('permits only the shell reader and its original label', () => {
  const substituted = GUARDED.replace(', label)\n}', ", 'Focus trail')\n}")
  const different = GUARDED.replace('exact: true', 'exact: false')
  const extra = GUARDED + '\nrequireShellEntries([], "Sent commands")'

  expect(guardedMigrationDifference(READ, GUARDED, TARGET)).toBeUndefined()
  expect(guardedMigrationDifference(READ, substituted, TARGET)).toBeDefined()
  expect(guardedMigrationDifference(READ, different, TARGET)).toBeDefined()
  expect(guardedMigrationDifference(READ, extra, TARGET)).toBeDefined()
  expect(
    guardedMigrationDifference(
      READ,
      GUARDED,
      'work/browser-tests/unrelated.mts',
    ),
  ).toBeDefined()
})
