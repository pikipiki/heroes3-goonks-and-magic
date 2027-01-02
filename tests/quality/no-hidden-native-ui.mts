import { getPropertyName, getStaticValue } from '@eslint-community/eslint-utils'
import { isHiddenDeclaration, isHiddenStyleText } from './dom-visibility.mjs'

import type { Rule, Scope } from 'eslint'
import type { Expression, MemberExpression, Node } from 'estree'
import type { ReadStaticMarkup as ReadStatic } from './no-hidden-native-markup.types.mts'
import type { Report, StyleName } from './no-hidden-native-ui.types.mts'

export default {
  meta: {
    type: 'problem',
    schema: [],
    messages: { hide: 'Remove inactive UI through the owner of the DOM node.' },
  },
  create(context: Rule.RuleContext): Rule.RuleListener {
    const report: Report = (node) => context.report({ node, messageId: 'hide' })
    const scope = (node: Node): Scope.Scope => context.sourceCode.getScope(node)
    const staticValue: ReadStatic = (node) => getStaticValue(node, scope(node))
    const propertyName = (node: MemberExpression): StyleName =>
      getPropertyName(node, scope(node))
    const couldBeTruthy = (node: Node): boolean =>
      Boolean((staticValue(node) ?? { value: true }).value)

    function mayHideWithStyle(property: StyleName, value: Expression): boolean {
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

    function isStyle(node: Node): boolean {
      return node.type === 'MemberExpression' && propertyName(node) === 'style'
    }

    return {
      AssignmentExpression(node): void {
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
      CallExpression(node): void {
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
} satisfies Rule.RuleModule
