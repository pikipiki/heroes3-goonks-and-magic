import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { scanImports } from '../../tools/migration-harness/import-guard-ast.mjs'

const sorted = (pairs) =>
  [...pairs].sort((a, b) => `${a[0]}:${a[1]}`.localeCompare(`${b[0]}:${b[1]}`))

describe('import-guard-ast scanImports', () => {
  it('inventories static, type and dynamic imports regardless of order', () => {
    const source = [
      "import value from './a.js'",
      "import type { T } from './b.js'",
      "export { x } from './c.js'",
      "const lazy = () => import('./d.js')",
      "type U = import('./e.js').U",
    ].join('\n')

    const result = scanImports(ts, 'fixture.ts', source)

    expect(sorted(result)).toEqual(
      sorted([
        ['static', './a.js'],
        ['type', './b.js'],
        ['static', './c.js'],
        ['dynamic', './d.js'],
        ['type', './e.js'],
      ]),
    )
  })

  it('rejects malformed source instead of inventing an inventory', () => {
    const malformed = "import { from './broken.js'"

    expect(() => scanImports(ts, 'fixture.ts', malformed)).toThrow()
  })

  it('rejects external source reference directives', () => {
    const withReference = [
      '/// <reference path="./other.ts" />',
      "import value from './a.js'",
    ].join('\n')

    expect(() => scanImports(ts, 'fixture.ts', withReference)).toThrow()
  })
})

it('counts each real parsed node once when the visitor reports it twice', () => {
  const repeatedVisitor = {
    ...ts,
    forEachChild(node, visit) {
      ts.forEachChild(node, (child) => {
        visit(child)
        visit(child)
      })
    },
  }
  expect(
    scanImports(repeatedVisitor, 'fixture.ts', "import x from './x.js'"),
  ).toEqual([['static', './x.js']])
})
