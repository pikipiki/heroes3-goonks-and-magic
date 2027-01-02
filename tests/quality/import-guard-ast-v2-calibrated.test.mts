import compiler from 'typescript'
import { describe, expect, it } from 'vitest'
import { scanImports } from '../../tools/migration-harness/import-guard-ast.mts'

import type { Node } from 'typescript'

const sorted: (
  pairs: readonly (readonly string[])[],
) => (readonly string[])[] = (pairs) =>
  [...pairs].sort((left, right) =>
    `${left[0]}:${left[1]}`.localeCompare(`${right[0]}:${right[1]}`),
  )

describe('import-guard-ast scanImports', () => {
  it('inventories static, type and dynamic imports regardless of order', () => {
    const source = [
      "import value from './a.js'",
      "import type { T } from './b.js'",
      "export { x } from './c.js'",
      "const lazy = () => import('./d.js')",
      "type U = import('./e.js').U",
    ].join('\n')

    const result = scanImports(compiler, 'fixture.ts', source)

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

    expect(() => scanImports(compiler, 'fixture.ts', malformed)).toThrow()
  })

  it('rejects external source reference directives', () => {
    const withReference = [
      '/// <reference path="./other.ts" />',
      "import value from './a.js'",
    ].join('\n')

    expect(() => scanImports(compiler, 'fixture.ts', withReference)).toThrow()
  })
})

it('counts each real parsed node once when the visitor reports it twice', () => {
  const repeatedVisitor = {
    ...compiler,
    forEachChild(node: Node, visit: (child: Node) => void): void {
      compiler.forEachChild(node, (child) => {
        visit(child)
        visit(child)
      })
    },
  }

  expect(
    scanImports(repeatedVisitor, 'fixture.ts', "import x from './x.js'"),
  ).toEqual([['static', './x.js']])
})
