import typescript from 'typescript'

import type { CallExpression, Expression, Node, SourceFile } from 'typescript'

import type { RequiredCall } from './migration-required-guard.types.mts'
import type {
  ActionAliasEdits,
  GuardEdit,
} from './migration-guard-aliases.types.mts'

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
  return trustedDefaultImport(root, 'assert', 'node:assert/strict')
}

export function trustedDefaultImport(
  root: SourceFile,
  symbol: string,
  moduleName: string,
): boolean {
  const names = identifiers(root, symbol)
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
    typescript.isStringLiteral(path) && path.text === moduleName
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

    const assertion = symbol === 'assert' && directCall

    return assertion || usesTrustedMember(name)
  })
}

export function readsNumericField(callable: Expression): boolean {
  if (!typescript.isIdentifier(callable) || callable.text !== 'Number') {
    return false
  }

  const call = callable.parent

  if (!typescript.isCallExpression(call) || call.arguments.length !== 1) {
    return false
  }

  const [field] = call.arguments

  if (!field || !typescript.isPropertyAccessExpression(field)) {
    return false
  }

  const assertion = call.parent

  if (
    !typescript.isCallExpression(assertion) ||
    assertion.arguments[0] !== call
  ) {
    return false
  }

  if (
    !typescript.isIdentifier(field.expression) ||
    assertion.expression.getText() !== 'expect'
  ) {
    return false
  }

  const direct =
    !typescript.isOptionalChain(field) && field.name.text === 'value'
  const root = callable.getSourceFile()

  return direct && identifiers(root, 'Number').length === 1
}

export function usesOnlyMethods(
  root: SourceFile,
  receiver: string,
  methods: readonly string[],
): boolean {
  const names = identifiers(root, receiver)

  return names.every((name) => {
    const member = name.parent
    if (
      !typescript.isPropertyAccessExpression(member) ||
      member.expression !== name
    ) {
      return false
    }

    const call = member.parent
    const knownMethod = methods.includes(member.name.text)

    return (
      knownMethod &&
      typescript.isCallExpression(call) &&
      call.expression === member
    )
  })
}

const PLAYER_FIXTURE = 'tests/quality/hero-exchange-player-fixtures.mts'
const PANEL_BINDING = 'menu.panel === null ? null : within(menu.panel)'

export function guardedPanelEdits(
  proposed: SourceFile,
  target: string,
  calls: readonly RequiredCall[],
): GuardEdit[] {
  if (
    target !== PLAYER_FIXTURE ||
    !trustedNamedImport(proposed, 'within', 'storybook/test')
  ) {
    return []
  }

  const [binding, ...references] = identifiers(proposed, 'area')
  if (!binding || !references.length) {
    return []
  }

  const declaration = binding.parent
  if (
    !typescript.isVariableDeclaration(declaration) ||
    declaration.name !== binding
  ) {
    return []
  }

  const initializer = declaration.initializer
  if (!initializer || !typescript.isConditionalExpression(initializer)) {
    return []
  }

  if (initializer.getText(proposed) !== PANEL_BINDING) {
    return []
  }

  const guardedValues = new Set(calls.map((call) => call.arguments[0]))
  if (!references.every((reference) => guardedValues.has(reference))) {
    return []
  }

  const start = initializer.getStart(proposed)
  const stop = initializer.whenFalse.getStart(proposed)

  return [{ start, end: stop, text: '' }]
}

export function guardedActionBinding(
  previous: SourceFile,
  proposed: SourceFile,
  guard: RequiredCall,
  aliasEdits: ActionAliasEdits,
): GuardEdit[] {
  const action = guard.parent
  if (
    !typescript.isCallExpression(action) ||
    typescript.isOptionalChain(action)
  ) {
    return []
  }

  const method = action.expression
  if (
    !typescript.isPropertyAccessExpression(method) ||
    method.name.text !== 'activate'
  ) {
    return []
  }

  if (action.arguments.length !== 1 || action.arguments[0] !== guard) {
    return []
  }

  const binding = action.parent
  if (
    !typescript.isVariableDeclaration(binding) ||
    binding.initializer !== action
  ) {
    return []
  }

  const statement = binding.parent.parent
  if (!typescript.isVariableStatement(statement) || statement.modifiers) {
    return []
  }

  const edits = aliasEdits(previous, proposed, statement, new Set(), action)
  const [remove, replace] = edits
  if (!remove || !replace) {
    return []
  }

  const prefix = proposed.text.slice(
    action.getStart(proposed),
    guard.getStart(proposed),
  )
  const suffix = proposed.text.slice(guard.getEnd(), action.getEnd())
  const text = prefix + guard.arguments[0].getText(proposed) + suffix

  return [remove, { ...replace, text }]
}

export function readsCollector(value: CallExpression): boolean {
  const imported = trustedNamedImport(
    value.getSourceFile(),
    'runInNewContext',
    'node:vm',
  )
  const [identifier] = value.arguments
  const singleArgument = value.arguments.length === 1 && identifier
  if (!singleArgument || !typescript.isStringLiteral(identifier)) {
    return false
  }

  const parser = value.expression
  const namedCall =
    typescript.isIdentifier(parser) && parser.text === 'runInNewContext'

  return imported && namedCall && identifier.text === 'gc'
}

export function readsTerrainCatalogue(value: CallExpression): boolean {
  const parser = value.expression
  const direct = typescript.isIdentifier(parser) && parser.text === 'parseJsonc'

  return (
    direct &&
    trustedNamedImport(
      value.getSourceFile(),
      'parseJsonc',
      '../scripts/era-bridge/artifacts/importer.mjs',
    )
  )
}

export function readsSkillFixture(
  value: CallExpression,
  schema: 'skillProgram' | 'advancedCore',
): boolean {
  const parser = value.expression

  const compiler = schema === 'skillProgram'
  const name = compiler
    ? 'compileAdvancedClassSkillLevels'
    : 'advancedCoreFixture'
  const path = compiler
    ? '../scripts/era-bridge/gameplay/advanced-class-skill-levels.mjs'
    : '../work/browser-tests/wog-advanced-core-cases.mjs'
  const count = compiler ? 1 : 0
  if (!typescript.isIdentifier(parser) || parser.text !== name) {
    return false
  }

  return (
    value.arguments.length === count &&
    trustedNamedImport(value.getSourceFile(), name, path)
  )
}
