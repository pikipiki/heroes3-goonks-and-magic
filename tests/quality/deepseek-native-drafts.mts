import { relative } from 'node:path'
import typescript from 'typescript'

import { guardedMigrationDifference } from './migration-narrowing-guards.mts'
import {
  compilerDiagnostics,
  virtualProject,
} from './mechanical-typescript-project.mts'

import type { CompilerOptions, Expression, Node, SourceFile } from 'typescript'

const STATE = 'goonkMobileState'
const NATIVE = /^work\/browser-tests\/[a-z\d-]+-native-e2e\.mts$/u
const CALLBACK =
  /^(?:wait|(?:page|activePage|p)\.(?:evaluate|waitForFunction))$/u
const GUARD =
  "if (goonkMobileState === undefined) { throw new Error('Missing goonkMobileState') }"
const OPTIONAL_STATE = "TS18048: 'goonkMobileState' is possibly 'undefined'."

function readsStateFirst(expression: Expression): boolean {
  if (typescript.isParenthesizedExpression(expression)) {
    return readsStateFirst(expression.expression)
  }

  if (typescript.isBinaryExpression(expression)) {
    return readsStateFirst(expression.left)
  }

  if (typescript.isPrefixUnaryExpression(expression)) {
    return readsStateFirst(expression.operand)
  }

  const access =
    typescript.isPropertyAccessExpression(expression) ||
    typescript.isElementAccessExpression(expression)
  if (!access) {
    return false
  }

  const owner = expression.expression
  if (typescript.isIdentifier(owner)) {
    return owner.text === STATE && !expression.questionDotToken
  }

  return readsStateFirst(owner)
}

function callbackBody(node: Node): Expression | undefined {
  if (!typescript.isArrowFunction(node) || typescript.isBlock(node.body)) {
    return undefined
  }

  const parent = node.parent
  if (!typescript.isCallExpression(parent) || parent.arguments[0] !== node) {
    return undefined
  }

  if (!CALLBACK.test(parent.expression.getText())) {
    return undefined
  }

  return readsStateFirst(node.body) ? node.body : undefined
}

export function nativeDraft(tree: SourceFile, target: string): string {
  const original = tree.text
  if (!NATIVE.test(target)) {
    return original
  }

  const bodies: Expression[] = []

  function visit(node: Node): void {
    const body = callbackBody(node)
    if (body) {
      bodies.push(body)

      return
    }

    typescript.forEachChild(node, visit)
  }

  visit(tree)
  let draft = original
  for (const body of bodies.reverse()) {
    const opening = draft.slice(0, body.getStart())
    const closing = draft.slice(body.getEnd())
    const candidate =
      opening + '{ ' + GUARD + ' return ' + body.getText() + ' }' + closing
    if (!guardedMigrationDifference(original, candidate, target)) {
      draft = candidate
    }
  }

  return draft
}

function messages(diagnostics: readonly string[]): string[] {
  return diagnostics.map((message) => message.replace(/^.*?\): TS/u, 'TS'))
}

export function improvesState(
  before: readonly string[],
  after: readonly string[],
): boolean {
  const remaining = messages(before)
  for (const message of messages(after)) {
    const position = remaining.indexOf(message)
    if (position === -1) {
      return false
    }

    remaining.splice(position, 1)
  }

  return (
    remaining.length > 0 &&
    remaining.every((message) => message === OPTIONAL_STATE)
  )
}

export function nativeDrafts(
  files: ReadonlyMap<string, string>,
  options: CompilerOptions,
  trees: typescript.Program,
  errors: ReadonlyMap<string, readonly string[]>,
  root: string,
): Map<string, { source: string; diagnostics: readonly string[] }> {
  const drafts = new Map<string, string>()
  for (const [path, source] of files) {
    const tree = trees.getSourceFile(path)
    if (
      !tree ||
      !errors.get(path)?.some((message) => message.endsWith(OPTIONAL_STATE))
    ) {
      continue
    }

    const draft = nativeDraft(tree, relative(root, path))
    if (source !== draft) {
      drafts.set(path, draft)
    }
  }

  if (!drafts.size) {
    return new Map()
  }

  const project = virtualProject(new Map([...files, ...drafts]), options)
  const checked = compilerDiagnostics(project)
  const results = new Map<
    string,
    { source: string; diagnostics: readonly string[] }
  >()
  for (const path of new Set([...checked.keys(), ...errors.keys()])) {
    const baseline = errors.get(path) ?? []
    const diagnostics = checked.get(path) ?? []
    const source = drafts.get(path)
    if (source === undefined) {
      if (JSON.stringify(baseline) !== JSON.stringify(diagnostics)) {
        return new Map()
      }

      continue
    }

    if (!improvesState(baseline, diagnostics)) {
      return new Map()
    }

    results.set(path, { source, diagnostics })
  }

  return results
}
