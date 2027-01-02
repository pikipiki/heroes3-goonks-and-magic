import { getStaticValue } from '@eslint-community/eslint-utils'
import { restrictIdentifier } from './restrict-identifier.mts'

import type { Rule } from 'eslint'
import type { Node } from 'estree'

const fixedWait = restrictIdentifier(
  ['waitForTimeout', 'setTimeout'],
  'Wait for the preceding action, observable state or completion event instead of a fixed delay.',
)
const delayHelpers: ReadonlySet<unknown> = new Set(['wait', 'sleep', 'delay'])

export default {
  meta: fixedWait.meta,
  create(context: Rule.RuleContext): Rule.RuleListener {
    const staticValue = (node: Node): unknown =>
      getStaticValue(node, context.sourceCode.getScope(node))?.value

    return {
      ...fixedWait.create(context),
      CallExpression(node): void {
        const { callee, arguments: args } = node
        let name: unknown
        if (callee.type === 'Identifier') {
          name = callee.name
        } else if (callee.type === 'MemberExpression' && callee.computed) {
          name = staticValue(callee.property)
        } else if (
          callee.type === 'MemberExpression' &&
          'name' in callee.property
        ) {
          name = callee.property.name
        }

        if (!delayHelpers.has(name) || args[0] === undefined) return

        if (typeof staticValue(args[0]) === 'number') {
          context.report({ node, messageId: 'restricted' })
        }
      },
    }
  },
}
