import {
  isMuiElement,
  jsxAttribute,
  jsxDefinition,
  jsxString,
  jsxValue,
} from './jsx-a11y-props.mts'
import type { TSESLint, TSESTree } from '@typescript-eslint/utils'

const STATIC_ELEMENTS = new Set(['div', 'span'])
const KEYBOARD_PROPS = ['onKeyDown', 'onKeyUp', 'onKeyPress']
const EVENT_GUARDS = new Set([
  'preventDefault',
  'stopImmediatePropagation',
  'stopPropagation',
])

function isStaticContainer(
  context: TSESLint.RuleContext<'clickOnly', []>,
  opening: TSESTree.JSXOpeningElement,
): boolean {
  const { name } = opening

  if (name.type === 'JSXIdentifier' && STATIC_ELEMENTS.has(name.name)) {
    return true
  }

  const target = jsxString(jsxAttribute(opening, 'component'))

  const staticTarget = target !== undefined && STATIC_ELEMENTS.has(target)

  return staticTarget && isMuiElement(context, opening, 'Box')
}

function memberName(member: TSESTree.MemberExpression): string | undefined {
  const { computed, property } = member

  if (!computed && property.type === 'Identifier') {
    return property.name
  }

  if (computed && property.type === 'Literal') {
    return typeof property.value === 'string' ? property.value : undefined
  }

  return undefined
}

function isNonControlCall(call: TSESTree.CallExpression): boolean {
  const { callee } = call

  if (callee.type !== 'MemberExpression') {
    return callee.type === 'Identifier' && EVENT_GUARDS.has(callee.name)
  }

  const name = memberName(callee)
  const isGuard = name !== undefined && EVENT_GUARDS.has(name)
  const isConsole =
    callee.object.type === 'Identifier' && callee.object.name === 'console'

  return isGuard || isConsole
}

function hasControlAction(node: TSESTree.Node | null): boolean {
  if (node?.type === 'BlockStatement') {
    return node.body.some(hasControlAction)
  }

  if (
    node?.type === 'ExpressionStatement' ||
    node?.type === 'ChainExpression'
  ) {
    return hasControlAction(node.expression)
  }

  if (node?.type === 'ReturnStatement') {
    return hasControlAction(node.argument)
  }

  if (node?.type === 'IfStatement' || node?.type === 'ConditionalExpression') {
    return hasControlAction(node.consequent) || hasControlAction(node.alternate)
  }

  if (node?.type === 'LogicalExpression') {
    return hasControlAction(node.left) || hasControlAction(node.right)
  }

  if (node?.type === 'SequenceExpression') {
    return node.expressions.some(hasControlAction)
  }

  if (node?.type === 'CallExpression') {
    return !isNonControlCall(node)
  }

  return (
    node?.type === 'AssignmentExpression' || node?.type === 'UpdateExpression'
  )
}

function clickActivates(
  sourceCode: TSESLint.SourceCode,
  handler: ReturnType<typeof jsxValue>,
): boolean {
  if (
    handler?.type === 'ArrowFunctionExpression' ||
    handler?.type === 'FunctionExpression'
  ) {
    return hasControlAction(handler.body)
  }

  if (handler?.type === 'MemberExpression') {
    const name = memberName(handler)

    return name === undefined || !EVENT_GUARDS.has(name)
  }

  if (handler?.type !== 'Identifier') {
    return false
  }

  if (handler.name === 'undefined' || EVENT_GUARDS.has(handler.name)) {
    return false
  }

  const binding = jsxDefinition(sourceCode, handler, handler.name)

  if (
    binding?.type === 'FunctionName' &&
    binding.node.type === 'FunctionDeclaration'
  ) {
    return hasControlAction(binding.node.body)
  }

  if (binding?.type === 'Variable' && binding.parent.kind === 'const') {
    const callback = binding.node.init

    if (
      callback?.type === 'ArrowFunctionExpression' ||
      callback?.type === 'FunctionExpression'
    ) {
      return hasControlAction(callback.body)
    }
  }

  return true
}

function hasKeyboardHandler(
  context: TSESLint.RuleContext<'clickOnly', []>,
  opening: TSESTree.JSXOpeningElement,
): boolean {
  return KEYBOARD_PROPS.some((name) => {
    const handler = jsxValue(jsxAttribute(opening, name))

    return clickActivates(context.sourceCode, handler)
  })
}

function checkClickOnly(
  context: Readonly<TSESLint.RuleContext<'clickOnly', []>>,
): TSESLint.RuleListener {
  const { sourceCode } = context

  function checkOpening(opening: TSESTree.JSXOpeningElement): void {
    const hasSpread = opening.attributes.some(
      (part) => part.type === 'JSXSpreadAttribute',
    )

    if (hasSpread || !isStaticContainer(context, opening)) {
      return
    }

    const click = jsxAttribute(opening, 'onClick')

    if (!click || hasKeyboardHandler(context, opening)) {
      return
    }

    const handler = jsxValue(click)

    if (clickActivates(sourceCode, handler)) {
      context.report({ node: click, messageId: 'clickOnly' })
    }
  }

  return { JSXOpeningElement: checkOpening }
}

export const noClickOnlyStaticControl: TSESLint.RuleModule<'clickOnly'> = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      clickOnly:
        'Use a button for this action or provide keyboard activation on this element.',
    },
  },
  create: checkClickOnly,
}
