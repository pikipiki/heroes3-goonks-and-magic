import { format, resolveConfig } from 'prettier'
import {
  lintMechanicalCandidate,
  mechanicalLint,
} from './mechanical-candidate-lint.mts'
import { relative } from 'node:path'
import typescript from 'typescript'
import {
  guardedMigrationDifference,
  insideAssertion,
} from './migration-narrowing-guards.mts'
import { identifiers } from './migration-guard-imports.mts'
import { virtualProject } from './mechanical-typescript-project.mts'

import type { Node, SourceFile, Diagnostic } from 'typescript'
import type { DraftContext } from './deepseek-mechanical-hints.types.mts'

const MISSING_RECEIVER = /^TS(?:2531|2532|2533|18047|18048|18049): /u
const TEST_PATH = /^tests\/(?:quality\/)?[a-z\d.-]+\.test\.mts$/u

const MISSING_ELEMENT =
  /^TS2345: Argument of type '[^']+ \| null' is not assignable to parameter of type 'Element'\./u

function missingRead(message: string): boolean {
  return MISSING_RECEIVER.test(message) || MISSING_ELEMENT.test(message)
}

function awaitedClick(node: Node): boolean {
  const action = node.parent
  if (!typescript.isCallExpression(action) || action.arguments.length !== 1) {
    return false
  }

  const awaited = action.parent
  if (!typescript.isAwaitExpression(awaited) || action.arguments[0] !== node) {
    return false
  }

  const method = action.expression.getText()
  if (method !== 'userEvent.click' && method !== 'player.user.click') {
    return false
  }

  if (
    !typescript.isExpressionStatement(awaited.parent) ||
    insideAssertion(node)
  ) {
    return false
  }

  return !typescript.findAncestor(node, typescript.isTryStatement)
}

export function testDiagnostic(stage: string, message: string): boolean {
  if (stage === 'assignments') {
    return /^TS(?:7005|7034): Variable /u.test(message)
  }

  return stage === 'reads' && missingRead(message)
}

function ordinaryRead(node: typescript.PropertyAccessExpression): boolean {
  if (typescript.isOptionalChain(node) || insideAssertion(node)) {
    return false
  }

  const owner = node.parent
  if (typescript.isBinaryExpression(owner) && owner.left === node) {
    return false
  }

  return !typescript.findAncestor(node, typescript.isTryStatement)
}

function checkedSource(
  tree: SourceFile,
  diagnostics: readonly Diagnostic[],
  target: string,
): string {
  const starts = new Map<number, number | undefined>()
  const clicks = new Map<number, number | undefined>()
  for (const { code, start, length, messageText } of diagnostics) {
    if (start !== undefined && target.endsWith('.dom.test.mts')) {
      const reason = typescript.flattenDiagnosticMessageText(messageText, '\n')
      if (MISSING_ELEMENT.test(`TS${code}: ${reason}`)) {
        clicks.set(start, length)
      }
    }

    if (start !== undefined && MISSING_RECEIVER.test(`TS${code}: `)) {
      starts.set(start, length)
    }
  }

  const edits = new Map<number, string>()

  function visit(node: Node): void {
    const matchesClick =
      clicks.size > 0 && clicks.get(node.getStart(tree)) === node.getWidth(tree)
    if (matchesClick && awaitedClick(node)) {
      edits.set(node.getStart(tree), node.getText(tree))

      return
    }

    if (typescript.isPropertyAccessExpression(node)) {
      const value = node.expression
      const start = value.getStart(tree)
      const width = value.getWidth(tree)
      if (starts.get(start) === width && ordinaryRead(node)) {
        edits.set(start, value.getText(tree))

        return
      }
    }

    typescript.forEachChild(node, visit)
  }

  typescript.forEachChild(tree, visit)
  let source = tree.text
  for (const [offset, expression] of [...edits].reverse()) {
    const guard = `required(${expression}, 'test value')`
    source =
      source.slice(0, offset) + guard + source.slice(offset + expression.length)
  }

  const [first] = tree.statements
  const startsWithImport = first && typescript.isImportDeclaration(first)
  if (!edits.size || !startsWithImport) {
    return tree.text
  }

  const prefix = target.startsWith('tests/quality/') ? '../..' : '..'
  const addition = `import { required } from '${prefix}/src/browser/required-value.mts'\n`
  const index = first.getStart(tree)

  return source.slice(0, index) + addition + source.slice(index)
}

export function testReadDrafts(
  files: ReadonlyMap<string, string>,
  sources: ReadonlyMap<string, string>,
  context: DraftContext,
  root: string,
  residual: ReadonlyMap<string, readonly string[]>,
): Map<string, string> {
  const proposals = new Map<string, string>()
  let project: typescript.Program | undefined
  for (const [path, original] of files) {
    const target = relative(root, path)
    if (!TEST_PATH.test(target)) {
      continue
    }

    const errors = residual.get(path) ?? []
    const relevant = errors.some((text) =>
      missingRead(text.replace(/^.*?\): TS/u, 'TS')),
    )
    if (!relevant) {
      continue
    }

    project ??= virtualProject(sources, context.options, context.roots)
    const tree = project.getSourceFile(path)
    if (!tree || identifiers(tree, 'required').length) {
      continue
    }

    const draft = checkedSource(
      tree,
      project.getSemanticDiagnostics(tree),
      target,
    )
    if (
      draft !== tree.text &&
      !guardedMigrationDifference(original, draft, target)
    ) {
      proposals.set(path, draft)
    }
  }

  return proposals
}

function countsByRule(
  messages: readonly string[],
  input: string,
): Map<string, number> {
  const counts = new Map<string, number>()
  for (const message of messages) {
    if (!message.startsWith(input + ' ')) {
      continue
    }

    const match = /^(.+): (\d+) lint problems,/u.exec(message)
    if (match?.[1]) {
      counts.set(match[1], Number(match[2]))
    }
  }

  return counts
}

export async function screenTestReads(
  files: ReadonlyMap<string, string>,
  sources: ReadonlyMap<string, string>,
  reads: Map<string, string>,
  root: string,
  context: DraftContext,
): Promise<void> {
  const previous = new Map(sources)
  const prepared = new Map(sources)
  for (const [path, candidate] of reads) {
    const source = sources.get(path)
    const original = files.get(path)
    if (source === undefined || original === undefined) {
      reads.delete(path)
      continue
    }

    const options = { ...(await resolveConfig(path)), filepath: path }
    const formatted = await format(candidate, options)
    if (guardedMigrationDifference(original, formatted, relative(root, path))) {
      reads.delete(path)
      continue
    }

    previous.set(path, await format(source, options))
    prepared.set(path, formatted)
  }

  const before = mechanicalLint(
    root,
    virtualProject(previous, context.options, context.roots),
  )
  const after = mechanicalLint(
    root,
    virtualProject(prepared, context.options, context.roots),
  )
  for (const path of reads.keys()) {
    const output = relative(root, path)
    const input = output.replace(/\.mts$/u, '.mjs')
    const original = files.get(path)
    const prior = await lintMechanicalCandidate(
      before,
      input,
      output,
      previous.get(path) ?? '',
      original,
    )
    const next = await lintMechanicalCandidate(
      after,
      input,
      output,
      prepared.get(path) ?? '',
      original,
    )
    const allowed = countsByRule(prior, input)
    const current = countsByRule(next, input)
    const increased = [...current].some(
      ([rule, count]) => count > (allowed.get(rule) ?? 0),
    )
    if (increased || next.length > prior.length) {
      reads.delete(path)
    }
  }
}
