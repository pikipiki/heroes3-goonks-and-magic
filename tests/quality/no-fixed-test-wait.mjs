import { getStaticValue } from '@eslint-community/eslint-utils'
import { restrictIdentifier } from './restrict-identifier.mjs'

const fixedWait = restrictIdentifier(
  ['waitForTimeout', 'setTimeout'],
  'Wait for the preceding action, observable state or completion event instead of a fixed delay.',
)
const delayHelpers = new Set(['wait', 'sleep', 'delay'])

export default {
  meta: fixedWait.meta,
  create(context) {
    const staticValue = (node) =>
      getStaticValue(node, context.sourceCode.getScope(node))?.value
    return {
      ...fixedWait.create(context),
      CallExpression(node) {
        const { callee, arguments: args } = node
        const name =
          callee.type === 'Identifier'
            ? callee.name
            : callee.type === 'MemberExpression'
              ? callee.computed
                ? staticValue(callee.property)
                : callee.property.name
              : undefined
        if (!delayHelpers.has(name) || !args.length) return
        if (typeof staticValue(args[0]) === 'number') {
          context.report({ node, messageId: 'restricted' })
        }
      },
    }
  },
}
