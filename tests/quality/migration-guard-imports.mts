import typescript from 'typescript'

import type { Node, SourceFile } from 'typescript'

export function identifiers(root: Node, name: string): typescript.Identifier[] {
  const matches: typescript.Identifier[] = []

  function visit(node: Node): void {
    if (typescript.isIdentifier(node) && node.text === name) {
      matches.push(node)
    }

    typescript.forEachChild(node, visit)
  }

  visit(root)

  return matches
}

function usesTrustedMember(name: typescript.Identifier): boolean {
  const { parent } = name
  if (
    !typescript.isPropertyAccessExpression(parent) ||
    parent.expression !== name
  ) {
    return false
  }

  const usage = parent.parent
  if (typescript.isCallExpression(usage)) {
    return usage.expression === parent
  }

  return (
    name.text === 'vi' &&
    parent.name.text === 'advanceTimersByTime' &&
    typescript.isPropertyAssignment(usage) &&
    usage.initializer === parent
  )
}

export function trustedNamedImport(
  root: SourceFile,
  symbol: string,
  moduleName: string,
): boolean {
  const names = identifiers(root, symbol)
  const bindings = names.filter((name) =>
    typescript.isImportSpecifier(name.parent),
  )
  const [binding] = bindings
  if (bindings.length !== 1 || !binding) {
    return false
  }

  const specifier = binding.parent
  if (!typescript.isImportSpecifier(specifier)) {
    return false
  }

  const declaration = specifier.parent.parent.parent
  const path = declaration.moduleSpecifier
  const fromTrustedModule =
    typescript.isStringLiteral(path) && path.text === moduleName
  const valueBinding =
    !specifier.isTypeOnly && !specifier.parent.parent.isTypeOnly
  const unaliased = !specifier.propertyName && specifier.name === binding
  const validBinding = fromTrustedModule && valueBinding && unaliased
  if (!validBinding) {
    return false
  }

  return names.every((name) => {
    const parent = name.parent
    const directCall =
      typescript.isCallExpression(parent) && parent.expression === name

    const knownReference = binding === name || directCall

    return knownReference || usesTrustedMember(name)
  })
}

export function importedNodeAssert(root: SourceFile): boolean {
  const names = identifiers(root, 'assert')
  const bindings = names.filter((name) =>
    typescript.isImportClause(name.parent),
  )
  const [binding] = bindings
  if (bindings.length !== 1 || !binding) {
    return false
  }

  const clause = binding.parent
  if (!typescript.isImportClause(clause) || clause.name !== binding) {
    return false
  }

  const path = clause.parent.moduleSpecifier
  const strictModule =
    typescript.isStringLiteral(path) && path.text === 'node:assert/strict'
  if (clause.isTypeOnly || !strictModule) {
    return false
  }

  return names.every((name) => {
    if (name === binding) {
      return true
    }

    const { parent } = name
    const directCall =
      typescript.isCallExpression(parent) && parent.expression === name

    return directCall || usesTrustedMember(name)
  })
}
