import typescript from 'typescript'
import { guardedObject } from './migration-guard-return.mts'
import { rethrowsFileError } from './migration-reload-guard.mts'

import { sameErasedModule } from './check-erased-module.mts'
import { identifiers, importedNodeAssert } from './migration-guard-imports.mts'

import type { Expression, IfStatement, Node } from 'typescript'

import type { GuardEdit } from './migration-guard-aliases.types.mts'

export function restoredArrowExpression(
  guards: ReadonlySet<IfStatement>,
  clause: IfStatement,
): { body: typescript.Block; expression: Expression } | undefined {
  const block = clause.parent
  if (!typescript.isBlock(block) || !typescript.isArrowFunction(block.parent)) {
    return undefined
  }

  const statements = block.statements.filter(
    (statement) =>
      !typescript.isIfStatement(statement) || !guards.has(statement),
  )
  if (statements.length === 2) {
    const expression = guardedObject(block)

    return expression ? { body: block, expression } : undefined
  }

  const [returned] = statements
  const singleReturn = statements.length === 1 && returned
  const canRestore = singleReturn && typescript.isReturnStatement(returned)

  if (!canRestore || !returned.expression) {
    return undefined
  }

  const expression = returned.expression

  return { body: block, expression }
}

function bindingRemoved(
  statement: typescript.VariableStatement,
  edits: readonly GuardEdit[],
): boolean {
  return edits.some((edit) => {
    const coversStatement =
      edit.start === statement.getStart() && edit.end === statement.getEnd()

    return coversStatement && !edit.text
  })
}

export function unwrappedBranchEdits(
  editsToApply: readonly GuardEdit[],
  selected: ReadonlySet<IfStatement>,
): GuardEdit[] {
  const blocks = new Set<typescript.Block>()
  for (const guard of selected) {
    const body = guard.parent
    if (!typescript.isBlock(body)) {
      continue
    }

    const loop =
      typescript.isForOfStatement(body.parent) ||
      typescript.isForStatement(body.parent)
    const singleStatementOwner = typescript.isIfStatement(body.parent) || loop
    if (singleStatementOwner) {
      blocks.add(body)
    }
  }

  const edits = [...blocks].flatMap((body) => {
    const remaining = body.statements.filter((statement) => {
      const knownGuard =
        typescript.isIfStatement(statement) && selected.has(statement)

      const removedBinding =
        typescript.isVariableStatement(statement) &&
        bindingRemoved(statement, editsToApply)

      return !knownGuard && !removedBinding
    })
    const [statement] = remaining
    const singleStatement = remaining.length === 1 && statement
    if (!singleStatement || !typescript.isExpressionStatement(statement)) {
      return []
    }

    const opening = body.getStart()
    const afterClosing = body.getEnd()
    const closing = afterClosing - 1
    const afterOpening = opening + 1

    return [
      { start: opening, end: afterOpening, text: '' },
      { start: closing, end: afterClosing, text: '' },
    ]
  })

  return edits
}

function plainConstant(
  statement: typescript.Statement | undefined,
): statement is typescript.VariableStatement {
  if (!statement || !typescript.isVariableStatement(statement)) {
    return false
  }

  const flags =
    statement.declarationList.flags & typescript.NodeFlags.BlockScoped

  return !statement.modifiers && flags === typescript.NodeFlags.Const
}

export function guardedDeclarationEdits(
  editsToApply: readonly GuardEdit[],
  selected: ReadonlySet<IfStatement>,
): GuardEdit[] {
  const edits: GuardEdit[] = []
  for (const guard of selected) {
    const owner = guard.parent
    if (!typescript.isBlock(owner) && !typescript.isSourceFile(owner)) {
      continue
    }

    const { statements } = owner
    const index = statements.indexOf(guard)
    const previous = statements[index - 1]
    if (!plainConstant(previous) || bindingRemoved(previous, editsToApply)) {
      continue
    }

    const remaining = statements.slice(index + 1)
    const following = remaining.find(
      (statement) =>
        !typescript.isIfStatement(statement) || !selected.has(statement),
    )

    if (plainConstant(following) && !bindingRemoved(following, editsToApply)) {
      const start = previous.declarationList.getEnd()
      const keyword = following.getStart()
      const afterKeyword = keyword + 'const'.length
      edits.push({ start, end: previous.getEnd(), text: ',' })
      edits.push({ start: keyword, end: afterKeyword, text: '' })
    }
  }

  return edits
}

const CONFIG_TEST =
  'tools/migration-harness/native-coverage-fixtures/generic-vitest-config-native.test.mts'
const SETTINGS = '../../../tests/quality/vitest.config.mts'
const PROJECT_CHECK = `!config.test.projects.every(project =>
  typeof project === 'object' && project !== null &&
  'test' in project && project.test !== undefined)`

export function checksInlineProjects(
  expression: Expression,
  target: string,
): boolean {
  if (
    target !== CONFIG_TEST ||
    !typescript.isPrefixUnaryExpression(expression)
  ) {
    return false
  }

  const source = expression.getSourceFile()
  const names = identifiers(source, 'config')
  const [binding, ...references] = names
  if (!binding || !typescript.isImportClause(binding.parent)) {
    return false
  }

  const clause = binding.parent
  const path = clause.parent.moduleSpecifier
  const direct = clause.name === binding && !clause.isTypeOnly
  const trusted = typescript.isStringLiteral(path) && path.text === SETTINGS
  if (!direct || !trusted) {
    return false
  }

  for (const name of references) {
    const parent = name.parent
    if (
      !typescript.isPropertyAccessExpression(parent) ||
      parent.expression !== name
    ) {
      return false
    }
  }

  return sameErasedModule(PROJECT_CHECK, expression.getText(source))
}

export function ordinaryError(expression: Expression, target: string): boolean {
  if (rethrowsFileError(expression, target)) {
    return true
  }

  if (!typescript.isNewExpression(expression)) {
    return false
  }

  const { expression: constructor, arguments: args } = expression
  const [message] = args ?? []
  const hasMessage = args?.length === 1 && message !== undefined
  const nativeError =
    typescript.isIdentifier(constructor) && constructor.text === 'Error'

  const literalMessage = hasMessage && typescript.isStringLiteral(message)

  return nativeError && literalMessage
}

function checkedTuple(
  name: string,
  condition: Expression,
  member: Expression,
): boolean {
  if (
    !typescript.isBinaryExpression(condition) ||
    !typescript.isArrayLiteralExpression(member)
  ) {
    return false
  }

  const field = condition.left
  if (
    !typescript.isPropertyAccessExpression(field) ||
    typescript.isOptionalChain(field)
  ) {
    return false
  }

  const owner = field.expression.getText() === name
  const absent = sameErasedModule(
    field.getText() + ' === undefined',
    condition.getText(),
  )
  if (!owner || !absent) {
    return false
  }

  const [keyField, fallback] = member.elements
  const missingField = !keyField || !fallback
  if (missingField || member.elements.length !== 2) {
    return false
  }

  const keyRead =
    typescript.isPropertyAccessExpression(keyField) &&
    keyField.expression.getText() === name
  if (!keyRead || !typescript.isBinaryExpression(fallback)) {
    return false
  }

  const coalesced =
    fallback.operatorToken.kind === typescript.SyntaxKind.QuestionQuestionToken

  return (
    coalesced &&
    [fallback.left, fallback.right].every((access) => {
      if (
        !typescript.isPropertyAccessExpression(access) ||
        typescript.isOptionalChain(access)
      ) {
        return false
      }

      return access.expression.getText() === field.getText()
    })
  )
}

export function checksMappedRecord(
  guard: IfStatement,
  target: string,
  insideAssertion: (node: Node) => boolean,
): boolean {
  const block = guard.parent
  if (!typescript.isBlock(block) || block.statements[0] !== guard) {
    return false
  }

  const arrow = block.parent
  if (!typescript.isArrowFunction(arrow) || arrow.parameters.length !== 1) {
    return false
  }

  const [parameter] = arrow.parameters
  const condition = guard.expression
  if (!parameter || !typescript.isIdentifier(parameter.name)) {
    return false
  }

  const simple = !parameter.initializer && !parameter.dotDotDotToken
  const name = parameter.name.getText()
  if (!simple) {
    return false
  }

  const [, returned] = block.statements
  if (block.statements.length !== 2 || !returned) {
    return false
  }

  if (!typescript.isReturnStatement(returned)) {
    return false
  }

  const member = returned.expression
  if (!member) {
    return false
  }

  const directRead =
    typescript.isPropertyAccessExpression(member) &&
    !typescript.isOptionalChain(member) &&
    member.expression.getText() === name
  const direct = directRead
    ? sameErasedModule(name + ' === null', condition.getText())
    : checkedTuple(name, condition, member)
  const mapping = arrow.parent
  if (!direct || !typescript.isCallExpression(mapping)) {
    return false
  }

  const method = mapping.expression
  if (
    !typescript.isPropertyAccessExpression(method) ||
    method.name.text !== 'map'
  ) {
    return false
  }

  const assertion = mapping.parent
  if (
    !typescript.isCallExpression(assertion) ||
    assertion.arguments[0] !== mapping
  ) {
    return false
  }

  const strict = assertion.expression.getText() === 'assert.deepEqual'
  const statement = typescript.isExpressionStatement(assertion.parent)
  const standalone = statement && !insideAssertion(assertion)
  const directAssertion = strict && standalone
  const nodeTest = /^tests\/[\w-]+\.test\.mts$/u.test(target)
  const trusted = nodeTest && importedNodeAssert(guard.getSourceFile())

  return directAssertion && trusted
}
