import { fileIdentityField } from './migration-file-reader.mts'
import typescript from 'typescript'
import { sameErasedModule } from './check-erased-module.mts'
import {
  importedNodeAssert,
  trustedNamedImport,
  usesOnlyMethods,
} from './migration-guard-imports.mts'

import type {
  Expression,
  Identifier,
  Node,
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

function checkedByteOffset(
  initializer: Expression,
  access: typescript.ElementAccessExpression,
  statement: Statement,
  buffer: VariableDeclaration | undefined,
): boolean {
  const write = access.parent
  if (!typescript.isBinaryExpression(write) || write.left !== access) {
    return false
  }

  const direct =
    typescript.isExpressionStatement(statement) &&
    statement.expression === write
  if (
    !direct ||
    write.operatorToken.kind !== typescript.SyntaxKind.CaretEqualsToken
  ) {
    return false
  }

  if (!typescript.isIdentifier(access.expression) || !buffer?.initializer) {
    return false
  }

  const name = access.expression.text
  if (!typescript.isIdentifier(buffer.name) || buffer.name.text !== name) {
    return false
  }

  const source = buffer.initializer
  const directCall =
    typescript.isCallExpression(source) && !typescript.isOptionalChain(source)
  if (!directCall || source.expression.getText() !== 'Buffer.from') {
    return false
  }

  if (
    !usesOnlyMethods(statement.getSourceFile(), 'Buffer', ['from', 'concat'])
  ) {
    return false
  }

  const offset =
    typescript.isBinaryExpression(initializer) &&
    initializer.operatorToken.kind === typescript.SyntaxKind.MinusToken
  if (!offset || !typescript.isNumericLiteral(initializer.right)) {
    return false
  }

  const length = initializer.left

  return (
    typescript.isPropertyAccessExpression(length) &&
    length.getText() === name + '.length'
  )
}

export function fixedAccessKey(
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

  if (!typescript.isPropertyAccessExpression(parent.parent)) {
    return checkedByteOffset(initializer, parent, statement, preceding.at(-1))
  }

  const property = parent.parent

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

export function checksListenerCall(
  guard: Node,
  insideAssertion: (node: Node) => boolean,
): boolean {
  const action = guard.parent
  if (!typescript.isCallExpression(action) || action.expression !== guard) {
    return false
  }

  if (
    !typescript.isCallExpression(guard) ||
    typescript.isOptionalChain(action)
  ) {
    return false
  }

  const [lookup] = guard.arguments
  if (!lookup || !typescript.isCallExpression(lookup)) {
    return false
  }

  const method = lookup.expression
  if (
    !typescript.isPropertyAccessExpression(method) ||
    method.name.text !== 'get'
  ) {
    return false
  }

  const optional =
    typescript.isOptionalChain(lookup) || typescript.isOptionalChain(method)
  const receiver = typescript.isIdentifier(method.expression)
  if (optional || !receiver) {
    return false
  }

  const [eventName] = lookup.arguments
  const literalName = eventName && typescript.isStringLiteral(eventName)
  if (!literalName || lookup.arguments.length !== 1) {
    return false
  }

  const statement = typescript.findAncestor(
    action,
    typescript.isExpressionStatement,
  )
  if (!statement || insideAssertion(statement)) {
    return false
  }

  const root = guard.getSourceFile()
  const expected = 'expect(() => ' + action.getText(root) + ').not.toThrow()'

  return (
    trustedNamedImport(root, 'expect', 'vitest') &&
    sameErasedModule(expected, statement.expression.getText(root))
  )
}

export function checksIndexedSum(
  guard: Node,
  insideAssertion: (node: Node) => boolean,
): boolean {
  const addition = guard.parent
  if (!typescript.isBinaryExpression(addition) || addition.right !== guard) {
    return false
  }

  const plus = addition.operatorToken.kind === typescript.SyntaxKind.PlusToken
  if (!plus || !typescript.isNumericLiteral(addition.left)) {
    return false
  }

  const comparison = addition.parent
  if (
    !typescript.isCallExpression(comparison) ||
    comparison.arguments[1] !== addition
  ) {
    return false
  }

  const statement = comparison.parent
  if (
    !typescript.isExpressionStatement(statement) ||
    insideAssertion(statement)
  ) {
    return false
  }

  const root = guard.getSourceFile()
  const strict =
    importedNodeAssert(root) &&
    comparison.expression.getText(root) === 'assert.equal'
  if (!strict || !typescript.isCallExpression(guard)) {
    return false
  }

  const [lookup] = guard.arguments
  if (!lookup || !typescript.isElementAccessExpression(lookup)) {
    return false
  }

  return (
    typescript.isIdentifier(lookup.expression) &&
    typescript.isIdentifier(lookup.argumentExpression)
  )
}

export function checksFileIdentity(
  guard: Node,
  insideAssertion: (node: Node) => boolean,
): boolean {
  const field = fileIdentityField(guard)
  if (!field) {
    return false
  }

  const root = guard.getSourceFile()
  const comparison = field.parent
  if (field.name.text !== 'ino' || !typescript.isCallExpression(comparison)) {
    return false
  }

  const direct =
    comparison.arguments.length === 2 && comparison.arguments.includes(field)
  if (!direct || typescript.isOptionalChain(comparison)) {
    return false
  }

  const statement = comparison.parent
  if (
    !typescript.isExpressionStatement(statement) ||
    insideAssertion(statement)
  ) {
    return false
  }

  const method = comparison.expression.getText(root)
  if (method !== 'assert.equal' && method !== 'assert.notEqual') {
    return false
  }

  return importedNodeAssert(root)
}
