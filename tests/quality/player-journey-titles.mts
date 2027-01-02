import { parse } from '@typescript-eslint/parser'
import { required } from '../../src/browser/required-value.mts'
import type { TSESTree } from '@typescript-eslint/utils'

declare const Array: { isArray(value: unknown): value is unknown[] }
const INACTIVE = new Set<unknown>(['skip', 'todo', 'fails', 'skipIf', 'runIf'])

function calleeNames(node: TSESTree.Node): (string | undefined)[] {
  if (node.type === 'Identifier') {
    return [node.name]
  }

  if (node.type === 'MemberExpression') {
    const property = 'name' in node.property ? node.property.name : undefined

    return [...calleeNames(node.object), property]
  }

  if (node.type === 'CallExpression') {
    return calleeNames(node.callee)
  }

  if (node.type === 'TaggedTemplateExpression') {
    return calleeNames(node.tag)
  }

  return []
}

function literalText(node: TSESTree.Node | undefined): unknown {
  if (node?.type === 'Literal') {
    return node.value
  }

  if (node?.type === 'TemplateLiteral' && !node.expressions.length) {
    return required(node.quasis[0], 'template literal').value.cooked
  }

  return undefined
}

function skipsByOption(node: TSESTree.CallExpression): boolean {
  const skipped = node.arguments.some(
    (argument) =>
      argument.type === 'ObjectExpression' &&
      argument.properties.some((field) => {
        const property = 'key' in field ? field.key : undefined
        const named = property && 'name' in property

        return INACTIVE.has(named ? property.name : undefined)
      }),
  )

  return skipped
}

function isCall(node: object): node is TSESTree.CallExpression {
  const call = 'type' in node && node.type === 'CallExpression'
  const fields = 'callee' in node && 'arguments' in node

  return call && fields
}

export function activeTestTitles(
  source: string,
  filePath = 'journey.test.ts',
): ReadonlySet<unknown> {
  const titles = new Set<unknown>()

  function visit(node: unknown): void {
    if (Array.isArray(node)) {
      return node.forEach(visit)
    }

    const typed = typeof node === 'object' && node !== null && 'type' in node
    if (!typed || typeof node.type !== 'string') {
      return undefined
    }

    if (isCall(node)) {
      const [root, ...modifiers] = calleeNames(node.callee)
      if (root !== undefined && ['describe', 'it', 'test'].includes(root)) {
        if (
          modifiers.some((name) => INACTIVE.has(name)) ||
          skipsByOption(node)
        ) {
          return undefined
        }

        const title = literalText(node.arguments[0])
        if (root !== 'describe' && title) {
          titles.add(title)
        }
      }
    }

    for (const [field, child] of Object.entries(node)) {
      const nested = field !== 'parent' && child && typeof child === 'object'
      if (nested) {
        visit(child)
      }
    }

    return undefined
  }

  visit(parse(source, { sourceType: 'module', filePath }).body)

  return titles
}
