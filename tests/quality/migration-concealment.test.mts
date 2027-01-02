import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { concealmentLayout } from './migration-concealment.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const SCANNERS = [
  {
    module: 'dom-concealment',
    fixture: 'css-dom-ead5bc10',
    token: '999',
    replacement: '998',
  },
  {
    module: 'script-concealment',
    fixture: 'script-concealment-c39061f7',
    token: 'node.arguments[1]',
    replacement: 'node.arguments[0]',
  },
  {
    module: 'concealment-review',
    fixture: 'concealment-review-86693636',
    token: 'existed(scriptScanner)',
    replacement: 'false',
  },
]

test.each(SCANNERS)(
  'verifies the guards and the identity of $module',
  ({ module, fixture, token, replacement }) => {
    const target = 'tests/quality/' + module + '.mts'
    const path = new URL('./fixtures/' + fixture + '.txt', import.meta.url)
    const source = readFileSync(path, 'utf8')
    const checked = concealmentLayout(source, target)
    const changed = checked.replace(token, replacement)
    const other = source + '\n'

    expect(concealmentLayout(source, 'other.mts')).toBe(source)
    expect(concealmentLayout(other, target)).toBe(other)
    expect(checked).not.toBe(source)
    expect(changed).not.toBe(checked)
    expect(guardedMigrationDifference(source, checked, target)).toBeUndefined()
    expect(guardedMigrationDifference(source, changed, target)).toBeDefined()
  },
)
