import typescript from 'typescript'

import type {
  CallExpression,
  Diagnostic,
  Expression,
  Node,
  SourceFile,
  TypeChecker,
} from 'typescript'

const IMPLICIT_VARIABLE = 7034
const UNSAFE_PRINTED_TYPE = /\b(?:any|unknown|never)\b|\bimport\s*\(/u
const UNSAFE_RESULT =
  typescript.TypeFlags.Any |
  typescript.TypeFlags.Unknown |
  typescript.TypeFlags.Never

function factoryType(
  value: Expression,
  declaration: Node,
  checker: TypeChecker,
): string | undefined {
  const awaited = typescript.isAwaitExpression(value)
  const call = awaited ? value.expression : value
  if (!typescript.isCallExpression(call)) {
    return undefined
  }

  const factory = call.expression
  if (!typescript.isIdentifier(factory)) {
    return undefined
  }

  const symbol = checker.getSymbolAtLocation(factory)
  const visible = checker.resolveName(
    factory.text,
    declaration,
    typescript.SymbolFlags.Value,
    false,
  )
  if (!symbol || symbol !== visible) {
    return undefined
  }

  const returned = checker.getTypeAtLocation(value)
  if (returned.flags & UNSAFE_RESULT) {
    return undefined
  }

  const type = `ReturnType<typeof ${factory.text}>`

  return awaited ? `Awaited<${type}>` : type
}

function bindingFactoryType(
  value: Expression,
  declaration: Node,
  checker: TypeChecker,
): string | undefined {
  const directly = factoryType(value, declaration, checker)
  if (directly || !typescript.isIdentifier(value)) {
    return directly
  }

  const binding = checker.getSymbolAtLocation(value)?.valueDeclaration
  if (!binding || !typescript.isBindingElement(binding)) {
    return undefined
  }

  const { parent } = binding
  if (!typescript.isObjectBindingPattern(parent) || binding.dotDotDotToken) {
    return undefined
  }

  const variable = parent.parent
  if (!typescript.isVariableDeclaration(variable) || !variable.initializer) {
    return undefined
  }

  const field = binding.propertyName ?? binding.name
  if (!typescript.isIdentifier(field) || binding.initializer) {
    return undefined
  }

  const container = factoryType(variable.initializer, declaration, checker)
  if (!container) {
    return undefined
  }

  return `${container}[${JSON.stringify(field.text)}]`
}

function collectArrayElements(
  call: CallExpression,
  source: SourceFile,
  checker: TypeChecker,
  implicit: ReadonlySet<number | undefined>,
  arrays: Map<number, Set<string | undefined>>,
): void {
  const { expression, arguments: elements } = call
  if (!typescript.isPropertyAccessExpression(expression)) {
    return
  }

  const { expression: target, name: method } = expression
  if (!typescript.isIdentifier(target) || method.text !== 'push') {
    return
  }

  const declaration = checker.getSymbolAtLocation(target)?.valueDeclaration
  if (!declaration || !typescript.isVariableDeclaration(declaration)) {
    return
  }

  if (declaration.getSourceFile() !== source) {
    return
  }

  if (!implicit.has(declaration.name.getStart(source))) {
    return
  }

  const { initializer, name, type } = declaration
  if (type || !initializer) {
    return
  }

  if (!typescript.isArrayLiteralExpression(initializer)) {
    return
  }

  if (initializer.elements.length > 0) {
    return
  }

  const offset = name.getEnd()
  const known = arrays.get(offset) ?? new Set<string | undefined>()
  for (const element of elements) {
    if (typescript.isSpreadElement(element)) {
      known.add(undefined)
      continue
    }

    const value = checker.getTypeAtLocation(element)
    const widened = checker.getBaseTypeOfLiteralType(value)
    const printed = checker.typeToString(
      widened,
      declaration,
      typescript.TypeFormatFlags.NoTruncation,
    )
    known.add(UNSAFE_PRINTED_TYPE.test(printed) ? undefined : printed)
  }

  arrays.set(offset, known)
}

export function inferAssignmentAnnotations(
  source: SourceFile,
  checker: TypeChecker,
  diagnostics: readonly Diagnostic[],
): string {
  const implicitVariables = diagnostics.filter(
    ({ code }) => code === IMPLICIT_VARIABLE,
  )
  const implicit = new Set(implicitVariables.map(({ start }) => start))
  if (implicit.size === 0) {
    return source.text
  }

  const assignments = new Map<number, Set<string | undefined>>()

  const arrays = new Map<number, Set<string | undefined>>()

  function collect(node: Node): void {
    if (typescript.isCallExpression(node)) {
      collectArrayElements(node, source, checker, implicit, arrays)
    }

    const assignsIdentifier =
      typescript.isBinaryExpression(node) &&
      typescript.isIdentifier(node.left) &&
      node.operatorToken.kind === typescript.SyntaxKind.EqualsToken

    if (assignsIdentifier) {
      const symbol = checker.getSymbolAtLocation(node.left)
      const declaration = symbol?.valueDeclaration
      const local = declaration?.getSourceFile() === source
      if (local && typescript.isVariableDeclaration(declaration)) {
        const { name, type, initializer } = declaration
        const needsAnnotation = !type && !initializer

        if (needsAnnotation && implicit.has(name.getStart(source))) {
          const offset = name.getEnd()
          const known = assignments.get(offset) ?? new Set<string | undefined>()
          known.add(bindingFactoryType(node.right, declaration, checker))
          assignments.set(offset, known)
        }
      }
    }

    typescript.forEachChild(node, collect)
  }

  typescript.forEachChild(source, collect)
  for (const [offset, elements] of arrays) {
    if (elements.size === 0 || elements.has(undefined)) {
      continue
    }

    const union = [...elements].join(' | ')
    assignments.set(offset, new Set([`Array<${union}>`]))
  }

  let result = source.text
  for (const [offset, known] of [...assignments].sort(
    ([first], [second]) => second - first,
  )) {
    const [type] = known
    if (known.size === 1 && type) {
      result = result.slice(0, offset) + ': ' + type + result.slice(offset)
    }
  }

  return result
}
