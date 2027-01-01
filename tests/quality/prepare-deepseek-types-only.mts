import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import typescript from 'typescript'
import { z } from 'zod'

import {
  mechanicalHints,
  prepareBrowserDrafts,
  prepareTestReads,
} from './deepseek-mechanical-hints.mts'
import { namedOrderDraft } from './migration-named-orders.mts'
import { inferVitestCaseTypes } from './infer-mechanical-test-cases.mts'
import {
  compilerDiagnostics,
  compilerOptions,
  virtualProject,
} from './mechanical-typescript-project.mts'

import {
  screeningGroups,
  typedConsumers,
  withConsumerDiagnostics,
} from './deepseek-typescript-consumers.mts'
import { referenceSignatures } from './deepseek-reference-signatures.mts'

import type { SourceFile } from 'typescript'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const ACTIVE = z.object({
  active_source: z.array(z.string()),
  active_tool: z.array(z.string()),
  active_test: z.array(z.string()),
  design_prototype: z.array(z.string()),
})
const SOURCE =
  /^(?:scripts\/|tests\/|tools\/|work\/browser-tests\/|docs\/design-prototypes\/|docs\/ui-audit\/).*\.mjs$/u

function activeScope(): z.infer<typeof ACTIVE> {
  const serialized = execFileSync(
    process.execPath,
    ['tests/quality/scope-reconcile.mjs', '--javascript-scope'],
    { cwd: ROOT, encoding: 'utf8' },
  )
  const decoded: unknown = JSON.parse(serialized)

  return ACTIVE.parse(decoded)
}

function committedSource(filename: string): string {
  const working = readFileSync(resolve(ROOT, filename), 'utf8')
  const committed = execFileSync('git', ['show', 'HEAD:' + filename], {
    cwd: ROOT,
    encoding: 'utf8',
  })
  if (working !== committed) {
    throw new Error('Review the uncommitted changes before sending ' + filename)
  }

  return working
}

function dependencies(filename: string, known: ReadonlySet<string>): string[] {
  const source = readFileSync(resolve(ROOT, filename), 'utf8')
  const { importedFiles } = typescript.preProcessFile(source, true, true)
  const paths = importedFiles.map(({ fileName }) =>
    relative(ROOT, resolve(ROOT, dirname(filename), fileName)),
  )

  return paths.filter((dependency) => known.has(dependency))
}

function orderHelpers(scope: z.infer<typeof ACTIVE>): string[] {
  const tooling = scope.active_source.concat(scope.active_tool)
  const active = tooling
    .concat(scope.active_test)
    .filter((filename) => SOURCE.test(filename))
  const candidates = new Set(
    active.filter((filename) => !filename.endsWith('.test.mjs')),
  )
  const incoming = new Map<string, number>()
  for (const filename of active) {
    for (const dependency of dependencies(filename, candidates)) {
      incoming.set(dependency, (incoming.get(dependency) ?? 0) + 1)
    }
  }

  const helpers = new Set(
    tooling.filter((filename) => candidates.has(filename)),
  )
  for (const dependency of incoming.keys()) {
    helpers.add(dependency)
  }

  const visiting = new Set<string>()
  const ordered = new Set<string>()

  function visit(filename: string): void {
    if (visiting.has(filename) || ordered.has(filename)) {
      return
    }

    visiting.add(filename)
    for (const dependency of dependencies(filename, helpers)) {
      visit(dependency)
    }

    visiting.delete(filename)
    ordered.add(filename)
  }

  const priorities = [...helpers].sort(
    (first, second) => (incoming.get(second) ?? 0) - (incoming.get(first) ?? 0),
  )
  for (const filename of priorities) {
    visit(filename)
  }

  return [...ordered]
}

function literalCaseHints(
  source: SourceFile,
): { line: number; text: string }[] {
  const candidate = inferVitestCaseTypes(source)
  if (candidate === source.text) {
    return []
  }

  const original = source.text.split('\n')
  const lines = candidate.split('\n')
  const hints = []
  for (const [index, text] of lines.entries()) {
    if (original[index] !== text) {
      hints.push({ line: index + 1, text: text.trim() })
    }
  }

  return hints
}

async function prepareGroup(
  typed: ReadonlyMap<string, string>,
  records: Map<string, unknown>,
  withHints: boolean,
  withDrafts: boolean,
): Promise<void> {
  const options = compilerOptions()
  const consumers = typedConsumers(ROOT, typed.keys())
  const project = virtualProject(typed, options, consumers.keys())
  const errors = compilerDiagnostics(project)
  const hints = withHints ? mechanicalHints(typed, options, errors) : undefined
  const drafts = withDrafts
    ? prepareBrowserDrafts(typed, options, project, errors, ROOT)
    : undefined
  if (drafts) {
    const context = { options, roots: project.getRootFileNames() }
    await prepareTestReads(typed, context, ROOT, errors, drafts)
    for (const [path, original] of typed) {
      const current = drafts.get(path)?.source ?? original
      const source = namedOrderDraft(current, relative(ROOT, path))
      if (source !== current) {
        drafts.set(path, { source, diagnostics: errors.get(path) ?? [] })
      }
    }
  }

  const baseline = withConsumerDiagnostics(errors, consumers)
  const references = new Map(typed)
  for (const [path, draft] of drafts ?? []) {
    references.set(path, draft.source)
  }

  const prepared = drafts?.size
    ? virtualProject(references, options, consumers.keys())
    : project
  const residual = drafts?.size ? compilerDiagnostics(prepared) : errors
  const remaining = withConsumerDiagnostics(residual, consumers)
  for (const [absolute, source] of typed) {
    const target = relative(ROOT, absolute)
    const filename = target.replace(/\.mts$/u, '.mjs')
    const parsed = project.getSourceFile(absolute)
    if (!parsed) {
      throw new Error('Missing compiler source ' + target)
    }

    const current = drafts?.has(absolute) ? prepared : project
    const referenced = current.getSourceFile(absolute)
    if (!referenced) {
      throw new Error('Missing prepared source ' + target)
    }

    const draft = drafts?.get(absolute)
    const diagnostics = remaining.get(absolute) ?? []

    records.set(absolute, {
      input_path: filename,
      output_path: target,
      source,
      diagnostics: baseline.get(absolute) ?? [],
      native_draft: draft && { source: draft.source, diagnostics },
      references: referenceSignatures(referenced, current),
      case_type_hints: literalCaseHints(parsed),
      mechanical_type_hints: withHints
        ? (hints?.get(absolute) ?? null)
        : undefined,
    })
  }
}

async function prepare(
  requested: readonly string[],
  output: string,
  withHints: boolean,
  withDrafts: boolean,
): Promise<void> {
  const scope = activeScope()
  const activeFiles = Object.values(scope).flat()
  const active = new Set(activeFiles)
  const files = requested.length === 0 ? orderHelpers(scope) : requested
  const typed = new Map<string, string>()
  for (const filename of files) {
    if (!active.has(filename) || !SOURCE.test(filename)) {
      throw new Error('Source hors périmètre actif : ' + filename)
    }

    const source = committedSource(filename)
    const target = filename.replace(/\.mjs$/u, '.mts')
    typed.set(resolve(ROOT, target), source)
  }

  const records = new Map<string, unknown>()
  for (const group of screeningGroups(typed, true)) {
    if (group.size > 0) {
      await prepareGroup(group, records, withHints, withDrafts)
    }
  }

  if (records.size !== typed.size) {
    throw new Error('Préparation incomplète des modules demandés')
  }

  const entries = Array.from(typed.keys(), (filename) => records.get(filename))

  writeFileSync(output, JSON.stringify(entries, null, 2) + '\n', {
    mode: 0o600,
  })
}

const [, , output, ...argumentsList] = process.argv
const withHints = argumentsList.includes('--mechanical-hints')
const withDrafts = argumentsList.includes('--native-drafts')
const requested = argumentsList.filter(
  (argument) =>
    argument !== '--mechanical-hints' && argument !== '--native-drafts',
)
if (!output) {
  throw new Error(
    'Usage: prepare-deepseek-types-only.mts OUTPUT.json [--mechanical-hints] [--native-drafts] [SOURCE.mjs ...]',
  )
}

if (requested.length === 0) {
  writeFileSync(
    output,
    JSON.stringify(orderHelpers(activeScope()), null, 2) + '\n',
    { mode: 0o600 },
  )
} else {
  await prepare(requested, output, withHints, withDrafts)
}
