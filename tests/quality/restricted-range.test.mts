import { Linter } from 'eslint'
import { expect, test } from 'vitest'
import { restrictIdentifier } from './restrict-identifier.mts'

import type { Rule } from 'eslint'

const restriction = restrictIdentifier('blockedAction', 'Restricted call')

function create(context: Rule.RuleContext): Rule.RuleListener {
  const visitor = restriction.create(context)

  function Identifier(
    node: Parameters<NonNullable<Rule.RuleListener['Identifier']>>[0],
  ): void {
    const { range, ...missingRange } = node

    expect(range).toEqual([0, 'blockedAction'.length])

    visitor.Identifier?.(missingRange)
  }

  return { Identifier }
}

test('rejects a restricted identifier when the parser omits its source range', () => {
  const linter = new Linter()
  const check = { create }
  const settings = {
    plugins: { probe: { rules: { check } } },
    rules: { 'probe/check': 'error' },
  } satisfies Linter.Config

  expect(() => linter.verify('blockedAction()', settings)).toThrow(
    'Missing identifier range',
  )
})
