import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { TSESLint, TSESTree } from '@typescript-eslint/utils'

const MATERIAL = '@mui/material'
const FACADE = fileURLToPath(
  new URL('../../src/components/material/components.mjs', import.meta.url),
)

export function jsxAttribute(
  opening: TSESTree.JSXOpeningElement,
  name: string,
): TSESTree.JSXAttribute | undefined {
  return opening.attributes.findLast(
    (attribute): attribute is TSESTree.JSXAttribute => {
      const named =
        attribute.type === 'JSXAttribute' &&
        attribute.name.type === 'JSXIdentifier'

      return named && attribute.name.name === name
    },
  )
}

export function jsxValue(
  attribute: TSESTree.JSXAttribute | undefined,
):
  | TSESTree.JSXAttribute['value']
  | TSESTree.Expression
  | TSESTree.JSXEmptyExpression
  | undefined {
  const value = attribute?.value

  return value?.type === 'JSXExpressionContainer' ? value.expression : value
}

export function jsxString(
  attribute: TSESTree.JSXAttribute | undefined,
): string | undefined {
  const value = jsxValue(attribute)

  if (value?.type === 'TemplateLiteral' && value.expressions.length === 0) {
    return value.quasis.map(({ value }) => value.cooked).join('')
  }

  if (value?.type === 'Literal' && typeof value.value === 'string') {
    return value.value
  }

  return undefined
}

export function jsxDefinition(
  sourceCode: TSESLint.SourceCode,
  node: TSESTree.Node,
  name: string,
): TSESLint.Scope.Definition | undefined {
  let scope: TSESLint.Scope.Scope | null = sourceCode.getScope(node)

  while (scope && !scope.set.has(name)) {
    scope = scope.upper
  }

  const definitions = scope?.set.get(name)?.defs

  return definitions?.length === 1 ? definitions[0] : undefined
}

function isFacade(source: string, importer: string): boolean {
  const local = source.startsWith('./') || source.startsWith('../')

  return local && resolve(dirname(importer), source) === FACADE
}

export function isMuiElement(
  context: Pick<
    TSESLint.RuleContext<string, []>,
    'cwd' | 'filename' | 'sourceCode'
  >,
  opening: TSESTree.JSXOpeningElement,
  component: string,
): boolean {
  const tagName = opening.name
  const member = tagName.type === 'JSXMemberExpression'
  const reference = member ? tagName.object : tagName

  if (reference.type !== 'JSXIdentifier') {
    return false
  }

  const binding = jsxDefinition(context.sourceCode, opening, reference.name)

  if (binding?.type !== 'ImportBinding') {
    return false
  }

  const { node, parent } = binding

  if (parent.type !== 'ImportDeclaration') {
    return false
  }

  const source = parent.source.value
  const importer = resolve(context.cwd, context.filename)
  const shared = source === MATERIAL || isFacade(source, importer)

  if (parent.importKind === 'type') {
    return false
  }

  if (member) {
    const namespace = node.type === 'ImportNamespaceSpecifier'
    const matched = tagName.property.name === component

    return namespace && matched && shared
  }

  if (node.type === 'ImportSpecifier') {
    const imported = node.imported
    const name = imported.type === 'Identifier' ? imported.name : imported.value

    const namedValue = node.importKind !== 'type' && name === component

    return shared && namedValue
  }

  return (
    node.type === 'ImportDefaultSpecifier' &&
    source === `${MATERIAL}/${component}`
  )
}
