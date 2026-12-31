import { getStaticValue } from '@eslint-community/eslint-utils'

import type { Rule } from 'eslint'
import type { Node } from 'estree'
import type { RestrictedRule } from './restrict-identifier.types.mts'

export function restrictIdentifier(
  identifier: string | readonly string[],
  message: string,
): RestrictedRule {
  const identifiers = new Set<unknown>(
    Array.isArray(identifier) ? identifier : [identifier],
  )

  return {
    meta: {
      type: 'problem',
      schema: [],
      messages: { restricted: message },
    },
    create(context: Rule.RuleContext): Rule.RuleListener {
      const reportedPositions = new Set<number>()

      const report = (node: Node): void => {
        if (node.range === undefined) {
          throw new Error('Missing identifier range')
        }

        const [position] = node.range
        if (reportedPositions.has(position)) return

        reportedPositions.add(position)
        context.report({ node, messageId: 'restricted' })
      }

      const reportProperty = (node: Node): void => {
        if (node.type === 'Identifier' && identifiers.has(node.name)) return

        if (
          identifiers.has(
            getStaticValue(node, context.sourceCode.getScope(node))?.value,
          )
        )
          report(node)
      }

      return {
        Identifier(node: Node & { type: 'Identifier' }): void {
          if (identifiers.has(node.name)) report(node)
        },
        'MemberExpression[computed=true]'(node: { property: Node }): void {
          reportProperty(node.property)
        },
        ':matches(Property, MethodDefinition, PropertyDefinition):matches([computed=true], [key.type="Literal"])'(node: {
          key: Node
        }): void {
          reportProperty(node.key)
        },
        'ImportSpecifier[imported.type="Literal"]'(node: {
          imported: Node
        }): void {
          reportProperty(node.imported)
        },
        'ExportSpecifier[local.type="Literal"]'(node: { local: Node }): void {
          reportProperty(node.local)
        },
        'ExportSpecifier[exported.type="Literal"]'(node: {
          exported: Node
        }): void {
          reportProperty(node.exported)
        },
      }
    },
  }
}
