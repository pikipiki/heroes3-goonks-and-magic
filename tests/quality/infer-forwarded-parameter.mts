import typescript from 'typescript'

import type { ParameterDeclaration, TypeChecker } from 'typescript'

const PORTABLE_TYPES = new Set(['string', 'number', 'boolean', 'RegExp'])

export function forwardedParameterType(
  parameter: ParameterDeclaration,
  checker: TypeChecker,
): string | undefined {
  const { parent, name } = parameter
  if (!typescript.isArrowFunction(parent) || !typescript.isIdentifier(name)) {
    return undefined
  }

  const expression = parent.body
  if (!typescript.isCallExpression(expression) || parameter.dotDotDotToken) {
    return undefined
  }

  const binding = checker.getSymbolAtLocation(name)
  if (!binding) {
    return undefined
  }

  const forwarded = expression.arguments.filter(
    (argument) =>
      typescript.isIdentifier(argument) &&
      checker.getSymbolAtLocation(argument) === binding,
  )
  const [argument] = forwarded
  if (!argument || forwarded.length !== 1) {
    return undefined
  }

  if (checker.getResolvedSignature(expression)?.typeParameters?.length) {
    return undefined
  }

  const expected = checker.getContextualType(argument)
  if (!expected) {
    return undefined
  }

  const members = expected.isUnion() ? expected.types : [expected]
  const names = members.map((member) => checker.typeToString(member, parameter))
  if (!names.every((display) => PORTABLE_TYPES.has(display))) {
    return undefined
  }

  return names.join(' | ')
}
