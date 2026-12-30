import typescript from 'typescript'

import type { Expression, IfStatement } from 'typescript'

import type { GuardEdit } from './migration-guard-aliases.types.mts'

export function restoredArrowExpression(
  guards: ReadonlySet<IfStatement>,
  clause: IfStatement,
): { body: typescript.Block; expression: Expression } | undefined {
  const block = clause.parent
  if (!typescript.isBlock(block) || !typescript.isArrowFunction(block.parent)) {
    return undefined
  }

  const statements = block.statements.filter((statement) => {
    const removable =
      typescript.isIfStatement(statement) && guards.has(statement)

    return !removable
  })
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
