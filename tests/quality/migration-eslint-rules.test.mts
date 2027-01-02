import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { ruleLayout } from './migration-eslint-rules.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const RULES = [
  {
    module: 'no-hidden-react-ui',
    fixture: 'react-visibility-c1d396da',
    token: 'props.hidden !== false',
    replacement: 'props.hidden !== true',
  },
  {
    module: 'no-hidden-native-markup',
    fixture: 'native-markup-b23f7a41',
    token: 'outerHTML',
    replacement: 'textContent',
  },
  {
    module: 'no-fixed-test-wait',
    fixture: 'fixed-wait-e3d021f3',
    token: 'args[0] === undefined',
    replacement: 'args[0] !== undefined',
  },
]

test.each(RULES)(
  'verifies the guards and the identity of $module',
  ({ module, fixture, token, replacement }) => {
    const target = 'tests/quality/' + module + '.mts'
    const path = new URL('./fixtures/' + fixture + '.txt', import.meta.url)
    const source = readFileSync(path, 'utf8')
    const checked = ruleLayout(source, target)
    const changed = checked.replace(token, replacement)
    const other = source + '\n'

    expect(ruleLayout(source, 'other.mts')).toBe(source)
    expect(ruleLayout(other, target)).toBe(other)
    expect(checked).not.toBe(source)
    expect(changed).not.toBe(checked)
    expect(guardedMigrationDifference(source, checked, target)).toBeUndefined()
    expect(guardedMigrationDifference(source, changed, target)).toBeDefined()
  },
)
