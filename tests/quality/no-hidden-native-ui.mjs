import { getPropertyName, getStaticValue } from '@eslint-community/eslint-utils'
import { isHiddenDeclaration, isHiddenStyleText } from './dom-visibility.mjs'

export default {
  meta: {
    type: 'problem',
    schema: [],
    messages: { hide: 'Remove inactive UI through the owner of the DOM node.' },
  },
  create(context) {
    const report = (node) => context.report({ node, messageId: 'hide' })
    const scope = (node) => context.sourceCode.getScope(node)
    const staticValue = (node) => getStaticValue(node, scope(node))
    const propertyName = (node) => getPropertyName(node, scope(node))
    const couldBeTruthy = (node) =>
      Boolean((staticValue(node) ?? { value: true }).value)

    function mayHideWithStyle(property, value) {
      const constant = staticValue(value)
      if (constant) {
        return property === 'cssText'
          ? isHiddenStyleText(constant.value)
          : isHiddenDeclaration(property, constant.value)
      }
      if (value.type === 'ConditionalExpression') {
        return (
          mayHideWithStyle(property, value.consequent) ||
          mayHideWithStyle(property, value.alternate)
        )
      }
      if (value.type === 'LogicalExpression') {
        return (
          (value.operator !== '&&' && mayHideWithStyle(property, value.left)) ||
          mayHideWithStyle(property, value.right)
        )
      }
      return false
    }

    function isStyle(node) {
      return node.type === 'MemberExpression' && propertyName(node) === 'style'
    }

    return {
      AssignmentExpression(node) {
        if (node.left.type !== 'MemberExpression') return
        const property = propertyName(node.left)
        if (
          (property === 'hidden' && couldBeTruthy(node.right)) ||
          (property === 'style' && mayHideWithStyle('cssText', node.right)) ||
          (isStyle(node.left.object) && mayHideWithStyle(property, node.right))
        ) {
          report(node)
        }
      },
      CallExpression(node) {
        if (node.callee.type !== 'MemberExpression') return
        const method = propertyName(node.callee)
        const [name, value] = node.arguments
        if (!name || name.type === 'SpreadElement') return
        const property = staticValue(name)?.value
        if (typeof property !== 'string') return
        if (
          method === 'setAttribute' &&
          property.toLowerCase() === 'style' &&
          value &&
          value.type !== 'SpreadElement' &&
          mayHideWithStyle('cssText', value)
        ) {
          report(node)
        }
        if (property.toLowerCase() === 'hidden') {
          if (
            method === 'setAttribute' ||
            (method === 'toggleAttribute' && (!value || couldBeTruthy(value)))
          ) {
            report(node)
          }
        }
        if (
          method === 'setProperty' &&
          isStyle(node.callee.object) &&
          value &&
          value.type !== 'SpreadElement' &&
          mayHideWithStyle(property, value)
        ) {
          report(node)
        }
      },
    }
  },
}
