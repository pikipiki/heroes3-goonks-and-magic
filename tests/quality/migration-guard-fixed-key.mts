import typescript from 'typescript'

import type {
  Expression,
  Identifier,
  Statement,
  VariableDeclaration,
} from 'typescript'

export function fixedStringKey(
  initializer: Expression,
  usage: Identifier,
  statement: Statement,
  preceding: readonly (VariableDeclaration | undefined)[],
): boolean {
  const { parent } = usage
  if (
    !typescript.isElementAccessExpression(parent) ||
    parent.argumentExpression !== usage
  ) {
    return false
  }

  const property = parent.parent
  if (!typescript.isPropertyAccessExpression(property)) {
    return false
  }

  const entry = property.parent
  const propertyInReturn =
    typescript.isPropertyAssignment(entry) &&
    typescript.isReturnStatement(statement)
  if (!propertyInReturn || entry.parent !== statement.expression) {
    return false
  }

  const concatenation =
    typescript.isBinaryExpression(initializer) &&
    initializer.operatorToken.kind === typescript.SyntaxKind.PlusToken
  if (!concatenation || !typescript.isStringLiteral(initializer.right)) {
    return false
  }

  const prefix = initializer.left
  if (!typescript.isIdentifier(prefix)) {
    return false
  }

  for (const binding of preceding) {
    if (!binding?.initializer || !typescript.isIdentifier(binding.name)) {
      continue
    }

    if (binding.name.text === prefix.text) {
      return typescript.isStringLiteral(binding.initializer)
    }
  }

  return false
}
