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

export function unwrappedBranchEdits(
  selected: ReadonlySet<IfStatement>,
): GuardEdit[] {
  const blocks = new Set<typescript.Block>()
  for (const guard of selected) {
    const body = guard.parent
    if (!typescript.isBlock(body)) {
      continue
    }

    const singleStatementOwner =
      typescript.isIfStatement(body.parent) ||
      typescript.isForOfStatement(body.parent)
    if (singleStatementOwner) {
      blocks.add(body)
    }
  }

  const edits = [...blocks].flatMap((body) => {
    const remaining = body.statements.filter((statement) => {
      const knownGuard =
        typescript.isIfStatement(statement) && selected.has(statement)

      return !knownGuard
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
