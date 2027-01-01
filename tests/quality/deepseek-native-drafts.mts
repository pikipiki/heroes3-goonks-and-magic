import { relative } from 'node:path'
import typescript from 'typescript'

import { nativeWaitDraft } from './deepseek-native-waits.mts'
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
const WAIT_DIAGNOSTIC = /^TS(?:2554|7006|7031): /u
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
  withWait = false,
): boolean {
  const remaining = messages(before)
  for (const message of messages(after)) {
    const position = remaining.indexOf(message)
    if (position === -1) {
      return false
    }

    remaining.splice(position, 1)
  }

  const expected = remaining.every(
    (message) =>
      message === OPTIONAL_STATE || (withWait && WAIT_DIAGNOSTIC.test(message)),
  )

  return remaining.length > 0 && expected
}

function verifiedDrafts(
  files: ReadonlyMap<string, string>,
  drafts: Map<string, string>,
  options: CompilerOptions,
  errors: ReadonlyMap<string, readonly string[]>,
  withWait: boolean,
): Map<string, { source: string; diagnostics: readonly string[] }> {
  const results = new Map<
    string,
    { source: string; diagnostics: readonly string[] }
  >()
  while (drafts.size) {
    const project = virtualProject(new Map([...files, ...drafts]), options)
    const checked = compilerDiagnostics(project)
    const previous = drafts.size
    results.clear()
    for (const [path, source] of drafts) {
      const baseline = errors.get(path) ?? []
      const diagnostics = checked.get(path) ?? []
      if (!improvesState(baseline, diagnostics, withWait)) {
        drafts.delete(path)
        continue
      }

      results.set(path, { source, diagnostics })
    }

    if (previous !== drafts.size) {
      continue
    }

    const paths = new Set([...checked.keys(), ...errors.keys()])
    for (const path of paths) {
      if (drafts.has(path)) {
        continue
      }

      const baseline = JSON.stringify(errors.get(path) ?? [])
      const diagnostics = JSON.stringify(checked.get(path) ?? [])
      if (baseline !== diagnostics) {
        return new Map()
      }
    }

    return results
  }

  return new Map()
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

  const guarded = verifiedDrafts(files, drafts, options, errors, false)
  const sources = new Map(files)
  const residual = new Map(errors)
  for (const [path, entry] of guarded) {
    sources.set(path, entry.source)
    residual.set(path, entry.diagnostics)
  }

  const waits = new Map<string, string>()
  for (const [path, source] of sources) {
    const target = relative(root, path)
    const proposal = nativeWaitDraft(source, target)
    const original = files.get(path)
    if (proposal === source || original === undefined) {
      continue
    }

    if (!guardedMigrationDifference(original, proposal, target)) {
      waits.set(path, proposal)
    }
  }

  const typed = verifiedDrafts(sources, waits, options, residual, true)

  const combined = [...guarded, ...typed]

  return new Map(combined)
}
