import {
  browserFixtureModule,
  checksBrowserReads,
  GUARDED_BROWSER_FILES,
  commandEdits,
} from './migration-browser-guards.mts'
import {
  REPLAYED_TOOLS,
  REPLAYED_VISUAL_TOOLS,
} from './migration-replay-scope.mts'
import {
  checksFileIdentity,
  checksIndexedSum,
  checksListenerCall,
} from './migration-guard-fixed-key.mts'
import {
  guardedActionBinding,
  guardedPanelEdits,
} from './migration-guard-imports.mts'
import typescript from 'typescript'
import { shellEntryEdits } from './migration-shell-entries.mts'
import { checksCaptureRead } from './migration-reload-guard.mts'
import { validFixture, TOWN_TESTS } from './migration-json-reader.mts'
import { guardAliasEdits } from './migration-guard-aliases.mts'

import type { ImportDeclaration, Node, SourceFile } from 'typescript'

import type { RequiredCall } from './migration-required-guard.types.mts'
import type { GuardEdit } from './migration-guard-aliases.types.mts'

const ROOT_NODE_TEST = /^tests\/[a-z\d_.-]+\.test\.mts$/u
const ROOT_REQUIRED_VALUE = '../src/browser/required-value.mts'
const REQUIRED_VALUE = '../../src/browser/required-value.mts'
const QUALITY_TEST = /^tests\/quality\/[a-z\d_.-]+\.test\.mts$/u
const VISUAL_REQUIRED_VALUE = '../../../src/browser/required-value.mts'

function requiredImport(
  statement: ImportDeclaration,
  expectedSource: string,
  expectedName = 'required',
): string | undefined {
  const path = statement.moduleSpecifier
  const allowedPath =
    typescript.isStringLiteral(path) && path.text === expectedSource
  const clause = statement.importClause
  const named = clause?.namedBindings
  const valueImport = clause && !clause.isTypeOnly && !clause.name
  if (!allowedPath || !valueImport) {
    return undefined
  }

  if (!named || !typescript.isNamedImports(named)) {
    return undefined
  }

  const [binding] = named.elements
  const singleBinding = named.elements.length === 1 && binding
  if (!singleBinding || binding.isTypeOnly) {
    return undefined
  }

  const importedName = binding.propertyName ?? binding.name

  return importedName.text === expectedName ? binding.name.text : undefined
}

function directGuard(call: Node): call is RequiredCall {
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
  localName: string,
  insideAssertion: (node: Node) => boolean,
): RequiredCall[] {
  const calls: RequiredCall[] = []
  let invalid = false

  function visitPrevious(node: Node): void {
    if (typescript.isIdentifier(node) && node.text === localName) {
      invalid = true
    }

    typescript.forEachChild(node, visitPrevious)
  }

  function visitProposed(node: Node): void {
    if (node === declaration) {
      return
    }

    if (typescript.isIdentifier(node) && node.text === localName) {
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

function singleUseBinding(
  previous: SourceFile,
  proposed: SourceFile,
  call: RequiredCall,
): GuardEdit[] {
  const declaration = call.parent
  if (
    !typescript.isVariableDeclaration(declaration) ||
    declaration.initializer !== call
  ) {
    return []
  }

  const statement = declaration.parent.parent
  if (!typescript.isVariableStatement(statement) || statement.modifiers) {
    return []
  }

  return guardAliasEdits(
    previous,
    proposed,
    statement,
    new Set(),
    call.arguments[0],
  )
}

function requiredImports(
  proposed: SourceFile,
  expectedSource: string,
): Map<string, ImportDeclaration> {
  const imports = new Map<string, ImportDeclaration>()
  for (const statement of proposed.statements) {
    if (typescript.isImportDeclaration(statement)) {
      const localName = requiredImport(statement, expectedSource)
      if (localName) {
        imports.set(localName, statement)
      }
    }
  }

  return imports
}

function requiredValueEdits(
  previous: SourceFile,
  proposed: SourceFile,
  target: string,
  insideAssertion: (node: Node) => boolean,
): GuardEdit[] {
  const replayedTool = REPLAYED_TOOLS.has(target)
  const replayedScriptTool = target === 'scripts/check-migration-handover.mts'
  const rootNodeTest = ROOT_NODE_TEST.test(target)
  const testGate = QUALITY_TEST.test(target) || replayedTool || rootNodeTest
  const allowedScript = replayedScriptTool || GUARDED_BROWSER_FILES.has(target)
  if (!allowedScript && !testGate) {
    return []
  }

  const rootScopedGuard = replayedScriptTool || rootNodeTest
  const visual = REPLAYED_VISUAL_TOOLS.has(target)
  const localSource = visual ? VISUAL_REQUIRED_VALUE : REQUIRED_VALUE
  const expectedSource = rootScopedGuard ? ROOT_REQUIRED_VALUE : localSource
  const imports = requiredImports(proposed, expectedSource)
  const [binding] = imports
  if (imports.size !== 1 || !binding) {
    return []
  }

  const [localName, declaration] = binding
  const calls = guardCalls(
    previous,
    proposed,
    declaration,
    localName,
    (node) =>
      insideAssertion(node) &&
      !checksListenerCall(node, insideAssertion) &&
      !checksIndexedSum(node, insideAssertion) &&
      !checksFileIdentity(node, insideAssertion) &&
      !checksCaptureRead(node, target, insideAssertion),
  )
  if (!calls.length) {
    return []
  }

  if (
    GUARDED_BROWSER_FILES.has(target) &&
    !checksBrowserReads(target, calls, insideAssertion)
  ) {
    return []
  }

  const strip = {
    start: declaration.getStart(proposed),
    end: declaration.getEnd(),
    text: '',
  }
  const inlined = calls.flatMap((call): GuardEdit[] => {
    const bindingEdits = singleUseBinding(previous, proposed, call)
    if (bindingEdits.length) {
      return bindingEdits
    }

    const action = guardedActionBinding(
      previous,
      proposed,
      call,
      guardAliasEdits,
    )
    if (action.length) {
      return action
    }

    const [value] = call.arguments

    const awaited = typescript.isAwaitExpression(value)

    return [
      {
        start: call.getStart(proposed),
        end: value.getStart(proposed),
        text: awaited ? '(' : '',
      },
      { start: value.getEnd(), end: call.getEnd(), text: awaited ? ')' : '' },
    ]
  })

  const panels = guardedPanelEdits(proposed, target, calls)

  return [strip, ...inlined, ...panels]
}

const TOWN_FIXTURE = './qualify-town-fixture.mts'

function fixtureModule(target: string): string | undefined {
  const file = browserFixtureModule(target)
  if (file) {
    return file
  }

  if (TOWN_TESTS.has(target)) {
    return TOWN_FIXTURE
  }

  if (ROOT_NODE_TEST.test(target)) {
    return './quality/node-fixture.mts'
  }

  return QUALITY_TEST.test(target) ? './node-fixture.mts' : undefined
}

const FIXTURE_GUARD = 'requireFixture'

function fixtureEdits(
  previous: SourceFile,
  proposed: SourceFile,
  target: string,
  insideAssertion: (node: Node) => boolean,
): GuardEdit[] {
  const modulePath = fixtureModule(target)
  if (!modulePath) {
    return []
  }

  const declarations = proposed.statements.filter(
    typescript.isImportDeclaration,
  )
  const guards = declarations.filter(
    (statement) =>
      requiredImport(statement, modulePath, FIXTURE_GUARD) === FIXTURE_GUARD,
  )
  const [declaration] = guards
  const singleGuard = guards.length === 1 && declaration
  if (!singleGuard || declaration.attributes) {
    return []
  }

  const calls = guardCalls(
    previous,
    proposed,
    declaration,
    FIXTURE_GUARD,
    insideAssertion,
  )
  if (!calls.length || !calls.every((call) => validFixture(target, call))) {
    return []
  }

  const edits: GuardEdit[] = [
    {
      start: declaration.getStart(proposed),
      end: declaration.getEnd(),
      text: '',
    },
  ]
  for (const call of calls) {
    const binding = singleUseBinding(previous, proposed, call)
    if (binding.length) {
      edits.push(...binding)
      continue
    }

    const [value] = call.arguments
    edits.push({
      start: call.getStart(proposed),
      end: value.getStart(proposed),
      text: '',
    })
    edits.push({ start: value.getEnd(), end: call.getEnd(), text: '' })
  }

  return edits
}

export function additionalRequiredGuardEdits(
  previous: SourceFile,
  proposed: SourceFile,
  target: string,
  insideAssertion: (node: Node) => boolean,
): GuardEdit[] {
  const values = requiredValueEdits(previous, proposed, target, insideAssertion)
  const fixtures = fixtureEdits(previous, proposed, target, insideAssertion)
  const commands = commandEdits(previous, proposed, target, insideAssertion)

  const shell = shellEntryEdits(previous, proposed, target)

  return [...values, ...fixtures, ...commands, ...shell]
}
