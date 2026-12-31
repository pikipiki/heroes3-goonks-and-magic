import typescript from 'typescript'

import type {
  Expression,
  Identifier,
  Statement,
  VariableDeclaration,
} from 'typescript'

function fixedOutsideTry(statement: Statement, prefix: string): boolean {
  const block = statement.parent
  const attempt = block.parent
  if (!typescript.isTryStatement(attempt) || attempt.tryBlock !== block) {
    return false
  }

  const scope = attempt.parent
  if (!typescript.isBlock(scope)) {
    return false
  }

  for (const child of attempt.tryBlock.statements) {
    if (
      typescript.isExpressionStatement(child) ||
      typescript.isIfStatement(child)
    ) {
      continue
    }

    if (child === statement) {
      continue
    }

    if (!typescript.isVariableStatement(child)) {
      return false
    }

    for (const binding of child.declarationList.declarations) {
      if (
        !typescript.isIdentifier(binding.name) ||
        binding.name.text === prefix
      ) {
        return false
      }
    }
  }

  for (const sibling of scope.statements) {
    if (sibling === attempt) {
      break
    }

    if (!typescript.isVariableStatement(sibling)) {
      continue
    }

    const { declarations, flags } = sibling.declarationList
    if (!(flags & typescript.NodeFlags.Const) || declarations.length !== 1) {
      continue
    }

    const [binding] = declarations
    if (!binding?.initializer || !typescript.isIdentifier(binding.name)) {
      continue
    }

    if (binding.name.text === prefix) {
      return typescript.isStringLiteral(binding.initializer)
    }
  }

  return false
}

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

  return fixedOutsideTry(statement, prefix.text)
}
