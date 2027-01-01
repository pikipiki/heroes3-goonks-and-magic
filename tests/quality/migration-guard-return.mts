import typescript from 'typescript'

import { identifiers } from './migration-guard-imports.mts'

import type { Block, ObjectLiteralExpression } from 'typescript'

export function guardedObject(
  block: Block,
): ObjectLiteralExpression | undefined {
  const statements = block.statements
  const binding = statements.at(-2)
  const result = statements.at(-1)
  if (!binding || !typescript.isVariableStatement(binding)) {
    return undefined
  }

  if (!result || !typescript.isReturnStatement(result)) {
    return undefined
  }

  const value = result.expression
  if (!value || !typescript.isIdentifier(value)) {
    return undefined
  }

  const list = binding.declarationList
  const immutable =
    (list.flags & typescript.NodeFlags.BlockScoped) ===
    typescript.NodeFlags.Const
  if (!immutable || list.declarations.length !== 1) {
    return undefined
  }

  const [entry] = list.declarations
  if (!entry || !typescript.isIdentifier(entry.name)) {
    return undefined
  }

  const initial = entry.initializer
  if (!initial || !typescript.isObjectLiteralExpression(initial)) {
    return undefined
  }

  const name = value.text
  if (
    entry.name.text !== name ||
    identifiers(block.parent, name).length !== 2
  ) {
    return undefined
  }

  if (identifiers(block, 'eval').length !== 0) {
    return undefined
  }

  return initial
}
