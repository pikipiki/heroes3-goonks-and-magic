import {
  findVariable,
  getPropertyName,
  getStaticValue,
} from '@eslint-community/eslint-utils'
import { JSDOM } from 'jsdom'
import { isHiddenStyleText } from './dom-visibility.mjs'

const htmlMethods = new Map([
  ['insertAdjacentHTML', 1],
  ['setHTML', 0],
  ['setHTMLUnsafe', 0],
])

export function containsHiddenMarkup(markup) {
  if (typeof markup !== 'string' || !markup.includes('<')) return false
  const fragment = JSDOM.fragment(markup)
  return (
    fragment.querySelector('[hidden]') !== null ||
    [...fragment.querySelectorAll('[style]')].some((element) =>
      isHiddenStyleText(element.getAttribute('style')),
    )
  )
}

function hidesStaticMarkup(node, staticValue) {
  if (!node || node.type === 'SpreadElement') return false
  const evaluated = staticValue(node)
  if (evaluated) return containsHiddenMarkup(evaluated.value)
  if (node.type === 'ConditionalExpression') {
    return (
      hidesStaticMarkup(node.consequent, staticValue) ||
      hidesStaticMarkup(node.alternate, staticValue)
    )
  }
  if (node.type === 'LogicalExpression') {
    return (
      (node.operator !== '&&' && hidesStaticMarkup(node.left, staticValue)) ||
      hidesStaticMarkup(node.right, staticValue)
    )
  }
  return false
}

export function createNativeMarkupRule(hidesMarkup) {
  return {
    meta: {
      type: 'problem',
      schema: [],
      messages: { hide: 'Omit inactive UI from the markup at its source.' },
    },
    create(context) {
      const scope = (node) => context.sourceCode.getScope(node)
      const propertyName = (node) => getPropertyName(node, scope(node))
      const staticValue = (node) => getStaticValue(node, scope(node))

      function isMarkupFactory(reference, visited = new Set()) {
        if (reference?.type !== 'Identifier') return false
        const binding = findVariable(scope(reference), reference)
        if (!binding || visited.has(binding)) return false
        visited.add(binding)
        return binding.defs.some((definition) => {
          if (definition.type === 'ImportBinding') {
            return (
              definition.node.type === 'ImportSpecifier' &&
              definition.node.imported.name === 'renderMarkup'
            )
          }
          return (
            definition.type === 'Variable' &&
            definition.parent.kind === 'const' &&
            isMarkupFactory(definition.node.init, visited)
          )
        })
      }

      function markupArgument(callee) {
        if (callee.type === 'MemberExpression') {
          return htmlMethods.get(propertyName(callee))
        }
        return isMarkupFactory(callee) ? 1 : undefined
      }

      return {
        AssignmentExpression(node) {
          if (
            node.left.type === 'MemberExpression' &&
            ['innerHTML', 'outerHTML'].includes(propertyName(node.left)) &&
            hidesMarkup(node.right, staticValue)
          ) {
            context.report({ node, messageId: 'hide' })
          }
        },
        CallExpression(node) {
          const index = markupArgument(node.callee)
          if (
            index !== undefined &&
            hidesMarkup(node.arguments[index], staticValue)
          ) {
            context.report({ node, messageId: 'hide' })
          }
        },
      }
    },
  }
}

export default createNativeMarkupRule(hidesStaticMarkup)
