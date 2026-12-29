import typescript from 'typescript'

import type {
  Diagnostic,
  ElementAccessExpression,
  Node,
  SourceFile,
  TypeChecker,
  VariableDeclaration,
} from 'typescript'

const IMPLICIT_INDEX = 7053
const UNSAFE_TYPE = /\bany\b|\bimport\s*\(|\/private\/|\/Users\/|\/home\//u

function emptyDictionary(
  access: ElementAccessExpression,
  checker: TypeChecker,
): VariableDeclaration | undefined {
  const { expression } = access
  if (!typescript.isIdentifier(expression)) {
    return undefined
  }

  const declaration = checker.getSymbolAtLocation(expression)?.valueDeclaration
  if (!declaration || !typescript.isVariableDeclaration(declaration)) {
    return undefined
  }

  const { initializer, type } = declaration
  if (type || !initializer) {
    return undefined
  }

  const empty =
    typescript.isObjectLiteralExpression(initializer) &&
    initializer.properties.length === 0

  return empty ? declaration : undefined
}

function assignedType(
  access: ElementAccessExpression,
  checker: TypeChecker,
): string | undefined {
  const { parent } = access
  if (!typescript.isBinaryExpression(parent) || parent.left !== access) {
    return undefined
  }

  if (parent.operatorToken.kind !== typescript.SyntaxKind.EqualsToken) {
    return undefined
  }

  const value = checker.getTypeAtLocation(parent.right)
  const widened = checker.getBaseTypeOfLiteralType(value)
  const text = checker.typeToString(
    widened,
    parent.right,
    typescript.TypeFormatFlags.NoTruncation,
  )

  const printable = text !== '' && !UNSAFE_TYPE.test(text)

  return printable ? text : undefined
}

function indexLocations(diagnostics: readonly Diagnostic[]): Set<number> {
  const starts = new Set<number>()
  for (const { code, start } of diagnostics) {
    if (code === IMPLICIT_INDEX && start !== undefined) {
      starts.add(start)
    }
  }

  return starts
}

export function inferDictionaryAnnotations(
  source: SourceFile,
  checker: TypeChecker,
  diagnostics: readonly Diagnostic[],
): string {
  const locations = indexLocations(diagnostics)
  if (locations.size === 0) {
    return source.text
  }

  const dictionaries = new Map<number, Set<string>>()

  function collect(node: Node): void {
    const indexed =
      typescript.isElementAccessExpression(node) &&
      locations.has(node.getStart(source))
    if (indexed) {
      const target = emptyDictionary(node, checker)
      const type = assignedType(node, checker)
      if (target && type) {
        const offset = target.name.getEnd()
        const known = dictionaries.get(offset) ?? new Set<string>()
        known.add(type)
        dictionaries.set(offset, known)
      }
    }

    typescript.forEachChild(node, collect)
  }

  typescript.forEachChild(source, collect)
  let candidate = source.text
  for (const [offset, union] of [...dictionaries].sort(
    ([first], [second]) => second - first,
  )) {
    const value = [...union].map((type) => `(${type})`).join(' | ')
    const suffix = `: Record<string, ${value}>`
    candidate = candidate.slice(0, offset) + suffix + candidate.slice(offset)
  }

  return candidate
}
