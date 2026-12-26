import { isMuiElement, jsxAttribute, jsxValue } from './jsx-a11y-props.mts'
import type { TSESLint, TSESTree } from '@typescript-eslint/utils'

import type { IconNameContext } from './icon-button-name.types.mts'

const NAME_PROPS = ['aria-label', 'aria-labelledby', 'title']
const NATIVE_TAG = /^[a-z][a-z0-9]*$/u
const PASS_THROUGH = ['Box', 'Paper', 'Stack', 'Toolbar', 'Typography']
const OPAQUE_PROPS = new Set([
  'as',
  'children',
  'component',
  'dangerouslySetInnerHTML',
  'slots',
  'slotProps',
])
const STATIC_ELEMENTS = new Set([
  'bdi',
  'span',
  'strong',
  'em',
  'svg',
  'g',
  'path',
  'circle',
  'ellipse',
  'rect',
  'line',
  'polyline',
  'polygon',
  'title',
  'desc',
  'text',
])

function mayText(node: TSESTree.Node): boolean {
  if (node.type === 'JSXText') {
    return node.value.trim() !== ''
  }

  if (node.type === 'Literal') {
    return (
      typeof node.value === 'number' ||
      (typeof node.value === 'string' && node.value.trim() !== '')
    )
  }

  if (node.type === 'Identifier') {
    return node.name !== 'undefined'
  }

  return node.type !== 'JSXEmptyExpression'
}

function propMayText(
  opening: TSESTree.JSXOpeningElement,
  name: string,
): boolean {
  const value = jsxValue(jsxAttribute(opening, name))

  const present = value !== undefined && value !== null

  return present && mayText(value)
}

function mayBeHidden(opening: TSESTree.JSXOpeningElement): boolean {
  const hidden = jsxValue(jsxAttribute(opening, 'hidden'))
  const aria = jsxValue(jsxAttribute(opening, 'aria-hidden'))

  const hiddenAttribute =
    hidden?.type === 'Literal' && typeof hidden.value === 'string'

  if (hidden === null || hiddenAttribute) {
    return true
  }

  if (aria === null) {
    return true
  }

  return isPotentiallyHidden(hidden) || isPotentiallyHidden(aria)
}

function isPotentiallyHidden(value: ReturnType<typeof jsxValue>): boolean {
  if (value === undefined || value === null) {
    return false
  }

  if (value.type !== 'Literal') {
    return true
  }

  return value.value === true || value.value === 'true'
}

function mayHaveName(opening: TSESTree.JSXOpeningElement): boolean {
  return NAME_PROPS.some((name) => propMayText(opening, name))
}

function hasOpaqueProps(opening: TSESTree.JSXOpeningElement): boolean {
  return opening.attributes.some((part) => {
    if (part.type === 'JSXSpreadAttribute') {
      return true
    }

    return (
      part.name.type === 'JSXIdentifier' && OPAQUE_PROPS.has(part.name.name)
    )
  })
}

function mayReceiveName(
  context: IconNameContext,
  element: TSESTree.JSXElement,
): boolean {
  let ancestor: TSESTree.Node | null | undefined = element.parent

  while (ancestor && ancestor.type !== 'JSXElement') {
    ancestor = ancestor.parent
  }

  if (!ancestor) {
    return false
  }

  const opening = ancestor.openingElement
  const tagName = opening.name
  const native =
    tagName.type === 'JSXIdentifier' && NATIVE_TAG.test(tagName.name)

  if (native) {
    return tagName.name === 'label' || mayBeHidden(opening)
  }

  if (isMuiElement(context, opening, 'Tooltip')) {
    const described = jsxValue(jsxAttribute(opening, 'describeChild'))
    const suppliesName =
      described === undefined ||
      (described?.type === 'Literal' && described.value === false)

    return suppliesName && (mayHaveName(opening) || hasOpaqueProps(opening))
  }

  const passThrough = PASS_THROUGH.some((component) =>
    isMuiElement(context, opening, component),
  )
  const uncertain = hasOpaqueProps(opening) || mayBeHidden(opening)

  return !passThrough || uncertain
}

function definitelyDecorative(
  context: IconNameContext,
  child: TSESTree.JSXChild,
): boolean {
  if (child.type === 'JSXExpressionContainer') {
    return !mayText(child.expression)
  }

  if (child.type === 'JSXFragment') {
    return child.children.every((part) => definitelyDecorative(context, part))
  }

  if (child.type !== 'JSXElement') {
    return !mayText(child)
  }

  const opening = child.openingElement
  const tagName = opening.name
  const native =
    tagName.type === 'JSXIdentifier' && STATIC_ELEMENTS.has(tagName.name)
  const muiSvg = isMuiElement(context, opening, 'SvgIcon')
  const nativeImage = tagName.type === 'JSXIdentifier' && tagName.name === 'img'
  const supported = native || muiSvg || nativeImage

  if (!supported || hasOpaqueProps(opening)) {
    return false
  }

  if (mayBeHidden(opening)) {
    return true
  }

  if (mayHaveName(opening) || propMayText(opening, 'titleAccess')) {
    return false
  }

  if (nativeImage) {
    const imageAlt = jsxValue(jsxAttribute(opening, 'alt'))

    return imageAlt?.type === 'Literal' && imageAlt.value === ''
  }

  return child.children.every((part) => definitelyDecorative(context, part))
}

function checkIconNames(context: IconNameContext): TSESLint.RuleListener {
  function checkButton(element: TSESTree.JSXElement): void {
    const opening = element.openingElement
    const recognized = isMuiElement(context, opening, 'IconButton')
    const uncertain = hasOpaqueProps(opening) || mayBeHidden(opening)

    if (!recognized || uncertain) {
      return
    }

    if (mayHaveName(opening) || mayReceiveName(context, element)) {
      return
    }

    const decorative = element.children.every((child) =>
      definitelyDecorative(context, child),
    )

    if (decorative) {
      context.report({ node: opening.name, messageId: 'missingName' })
    }
  }

  return { JSXElement: checkButton }
}

export const iconButtonName: TSESLint.RuleModule<'missingName'> = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      missingName:
        'Give this icon button a name with aria-label, aria-labelledby, or visible text.',
    },
  },
  create: checkIconNames,
}
