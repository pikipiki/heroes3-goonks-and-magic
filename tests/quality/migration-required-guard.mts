import typescript from 'typescript'

import type {
  CallExpression,
  ImportDeclaration,
  Node,
  SourceFile,
} from 'typescript'

import type { GuardEdit } from './migration-guard-aliases.types.mts'

const REQUIRED_VALUE = '../../src/browser/required-value.mts'
const QUALITY_TEST = /^tests\/quality\/[a-z\d_.-]+\.test\.mts$/u
const REPLAYED_QUALITY_TOOLS = new Set([
  'tests/quality/qualification-fixtures.mts',
  'tests/quality/vitest.storybook.config.mts',
])

function requiredImport(
  statement: Node,
  expectedSource: string,
): statement is ImportDeclaration {
  if (!typescript.isImportDeclaration(statement)) {
    return false
  }

  const path = statement.moduleSpecifier
  const allowedPath =
    typescript.isStringLiteral(path) && path.text === expectedSource
  const clause = statement.importClause
  const named = clause?.namedBindings
  const valueImport = clause && !clause.isTypeOnly && !clause.name
  if (!allowedPath || !valueImport) {
    return false
  }

  if (!named || !typescript.isNamedImports(named)) {
    return false
  }

  const [binding] = named.elements
  const singleBinding = named.elements.length === 1 && binding
  if (!singleBinding || binding.isTypeOnly) {
    return false
  }

  return !binding.propertyName && binding.name.text === 'required'
}

function directGuard(call: Node): call is CallExpression {
  if (!typescript.isCallExpression(call) || typescript.isOptionalChain(call)) {
    return false
  }

  const [value, label] = call.arguments
  const singleValue = value !== undefined && !typescript.isSpreadElement(value)
  const literalLabel = label !== undefined && typescript.isStringLiteral(label)
  const expectedArguments = call.arguments.length === 2

  return expectedArguments && singleValue && literalLabel
}

function guardCalls(
  previous: SourceFile,
  proposed: SourceFile,
  declaration: ImportDeclaration,
  insideAssertion: (node: Node) => boolean,
): CallExpression[] {
  const calls: CallExpression[] = []
  let invalid = false

  function visitPrevious(node: Node): void {
    if (typescript.isIdentifier(node) && node.text === 'required') {
      invalid = true
    }

    typescript.forEachChild(node, visitPrevious)
  }

  function visitProposed(node: Node): void {
    if (node === declaration) {
      return
    }

    if (typescript.isIdentifier(node) && node.text === 'required') {
      const parent = node.parent
      const directCall = directGuard(parent) && parent.expression === node
      if (directCall && !insideAssertion(parent)) {
        calls.push(parent)
      } else {
        invalid = true
      }
    }

    typescript.forEachChild(node, visitProposed)
  }

  visitPrevious(previous)
  visitProposed(proposed)

  return invalid ? [] : calls
}

export function additionalRequiredGuardEdits(
  previous: SourceFile,
  proposed: SourceFile,
  target: string,
  insideAssertion: (node: Node) => boolean,
): GuardEdit[] {
  const replayedQualityTool = REPLAYED_QUALITY_TOOLS.has(target)
  const handoverTool = target === 'scripts/check-migration-handover.mts'
  const testGate = QUALITY_TEST.test(target) || replayedQualityTool
  if (!handoverTool && !testGate) {
    return []
  }

  const expectedSource = handoverTool
    ? '../src/browser/required-value.mts'
    : REQUIRED_VALUE
  const imports = proposed.statements.filter((statement) =>
    requiredImport(statement, expectedSource),
  )
  const [declaration] = imports
  if (imports.length !== 1 || !declaration) {
    return []
  }

  const calls = guardCalls(previous, proposed, declaration, insideAssertion)
  if (calls.length === 0) {
    return []
  }

  const strip = {
    start: declaration.getStart(proposed),
    end: declaration.getEnd(),
    text: '',
  }
  const inlined = calls.map((call) => {
    const [value] = call.arguments
    const text = value?.getText(proposed) ?? ''

    const start = call.getStart(proposed)
    const finish = call.getEnd()

    return { start, end: finish, text }
  })

  return [strip, ...inlined]
}
