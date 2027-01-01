import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { nativeProbeLayout } from './migration-native-probe.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const HEADER = "import fs from 'node:fs';\n"
const TARGET = 'tests/era-source-clone-lifetime.test.mts'
const HELPER = 'function nativeProbe(selector) {}'

test.each([
  ['clone-lifetime', 'selector'],
  ['vampire-clone', 'root, dispatch'],
])(
  'preserves the complete native program, arguments and assertions in %s',
  (suite, inputs) => {
    const path = 'tests/era-source-' + suite + '.test.mts'
    const source = readFileSync(
      new URL('../../' + path, import.meta.url),
      'utf8',
    )
    const start = source.indexOf('`#include')
    const finish = source.indexOf('`', start + 1)
    const template = source.slice(start, finish + 1)
    const write = 'fs.writeFileSync(cpp,'
    const opening = "\ntest('native',()=>{"
    const ending = ');assert(compiler)})'
    const original = HEADER + opening + write + template + ending
    const call = 'nativeProbe(' + inputs + ')'
    const builder = 'function ' + call + ' {return ' + template + '}'
    const candidate = HEADER + builder + opening + write + call + ending

    expect(
      guardedMigrationDifference(original, candidate, path),
    ).toBeUndefined()
    expect(
      guardedMigrationDifference(
        original,
        candidate.replace('assert(', 'ignored('),
        path,
      ),
    ).toBeDefined()
    expect(
      guardedMigrationDifference(
        original,
        candidate.replace(write + call, write + 'nativeProbe(other)'),
        path,
      ),
    ).toBeDefined()
    expect(
      guardedMigrationDifference(
        original,
        candidate.replace('assert(compiler)', ''),
        path,
      ),
    ).toBeDefined()
    expect(
      guardedMigrationDifference(
        original,
        candidate.replace('return ', 'notify();return '),
        path,
      ),
    ).toBeDefined()
    expect(
      guardedMigrationDifference(original, candidate, 'tests/other.test.mts'),
    ).toBeDefined()
  },
)

test('does not move any other template or statement', () => {
  const other =
    "\ntest('other',()=>{fs.writeFileSync(cpp,`#include <string>`);})"
  const empty = "\ntest('other',()=>{})"

  expect(nativeProbeLayout(HEADER, TARGET, HELPER)).toBe(HEADER)
  expect(nativeProbeLayout(empty, TARGET, HELPER)).toBe(empty)
  expect(nativeProbeLayout(other, TARGET, HELPER)).toBe(other)
  expect(nativeProbeLayout(other, TARGET, other)).toBe(other)
})
