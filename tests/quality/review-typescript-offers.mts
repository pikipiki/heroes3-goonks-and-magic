import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import typescript from 'typescript'
import { z } from 'zod'

import { sameErasedModule } from './check-erased-module.mts'
import { structureProblems } from './code-structure.mts'
import {
  lintMechanicalCandidate,
  mechanicalLint,
} from './mechanical-candidate-lint.mts'
import {
  compilerDiagnostics,
  compilerOptions,
  virtualProject,
} from './mechanical-typescript-project.mts'
import { readabilityProblems } from './readability.mts'
import { writingProblems } from './writing-rules.mjs'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const ACTIVE = z.object({
  active_source: z.array(z.string()),
  active_tool: z.array(z.string()),
  active_test: z.array(z.string()),
  design_prototype: z.array(z.string()),
})

const RESPONSES = z.array(
  z.object({
    module: z.string(),
    input_path: z.string(),
    output_path: z.string(),
    source: z.string(),
    reply: z.unknown(),
  }),
)
const REPLY = z.object({
  files: z.array(z.object({ path: z.string(), text: z.string() })).length(1),
})
const FORBIDDEN_TYPES = new Set([
  typescript.SyntaxKind.AnyKeyword,
  typescript.SyntaxKind.AsExpression,
  typescript.SyntaxKind.TypeAssertionExpression,
  typescript.SyntaxKind.NonNullExpression,
  typescript.SyntaxKind.ModuleDeclaration,
])
const CONTRACT_SUPPRESSION = /@ts-(?:expect-error|ignore|nocheck)/u
const BASELINE = z.record(z.string(), z.int().nonnegative())

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function unsafeSyntax(source: string, file: string): boolean {
  const tree = typescript.createSourceFile(
    file,
    source,
    typescript.ScriptTarget.Latest,
    true,
  )
  let unsupported = CONTRACT_SUPPRESSION.test(source)

  function check(node: typescript.Node): void {
    unsupported ||= FORBIDDEN_TYPES.has(node.kind)
    if (!unsupported) {
      typescript.forEachChild(node, check)
    }
  }

  check(tree)

  return unsupported
}

function styleProblems(
  counts: Readonly<Record<string, number>>,
  path: string,
  diagnostics: readonly string[],
): string[] {
  const grouped = Map.groupBy(diagnostics, (rule) => rule)
  const rejected: string[] = []
  for (const [rule, occurrences] of grouped) {
    const allowed = counts[path + ' ' + rule] ?? 0
    if (occurrences.length > allowed) {
      rejected.push(rule + ': ' + occurrences.length + ' > ' + allowed)
    }
  }

  return rejected
}

function styles(
  source: string,
  original: string,
  destination: string,
): string[] {
  const category = 'tests/quality/'
  const structure = BASELINE.parse(
    readJson(category + 'code-structure-baseline.json'),
  )
  const readability = BASELINE.parse(
    readJson(category + 'readability-baseline.json'),
  )
  const writing = BASELINE.parse(
    readJson(category + 'writing-rule-baseline.json'),
  )
  const phrasing = writingProblems(source, destination).flatMap(({ ruleId }) =>
    ruleId ? [ruleId] : [],
  )

  return [
    ...styleProblems(
      structure,
      original,
      structureProblems(source, destination),
    ),
    ...styleProblems(
      readability,
      original,
      readabilityProblems(source, destination),
    ),
    ...styleProblems(writing, original, phrasing),
  ]
}

function activeFiles(): Set<string> {
  const serialized = execFileSync(
    process.execPath,
    ['tests/quality/scope-reconcile.mjs', '--javascript-scope'],
    { cwd: ROOT, encoding: 'utf8' },
  )
  const decoded: unknown = JSON.parse(serialized)
  const scope = ACTIVE.parse(decoded)
  const paths = Object.values(scope).flat()

  return new Set(paths)
}

function candidate(
  entry: z.infer<typeof RESPONSES>[number],
  active: ReadonlySet<string>,
): string {
  const { input_path: input, output_path: output } = entry
  const pathAllowed = input.endsWith('.mjs') && active.has(input)
  if (!pathAllowed || output !== input.replace(/\.mjs$/u, '.mts')) {
    throw new Error('Unapproved source or destination')
  }

  const original = readFileSync(input, 'utf8')
  if (entry.source !== original) {
    throw new Error('The mechanically screened original changed')
  }

  const blocked = z
    .object({ blocked: z.string().min(1) })
    .safeParse(entry.reply)
  if (blocked.success) {
    throw new Error('DeepSeek signale un blocage : ' + blocked.data.blocked)
  }

  const { files } = REPLY.parse(entry.reply)
  const [offer] = files
  if (!offer || offer.path !== output) {
    throw new Error('Unapproved response path')
  }

  if (unsafeSyntax(offer.text, output)) {
    throw new Error(
      'Interdiction de any, cast, assertion non nulle, directive TS ou augmentation globale',
    )
  }

  if (!sameErasedModule(original, offer.text)) {
    throw new Error('L’AST exécutable après effacement des types a changé')
  }

  return offer.text
}

async function review(input: string, output: string): Promise<void> {
  const responses = RESPONSES.parse(readJson(input))
  const modules = new Set(responses.map(({ module }) => module))
  const destinations = new Set(responses.map(({ output_path }) => output_path))
  if (
    modules.size !== responses.length ||
    destinations.size !== responses.length
  ) {
    throw new Error('Résultats ambigus pour un même module ou chemin')
  }

  const active = activeFiles()
  const offers = new Map<string, string>()
  const syntaxFailures = new Map<string, string>()
  for (const entry of responses) {
    try {
      offers.set(resolve(ROOT, entry.output_path), candidate(entry, active))
    } catch (error) {
      syntaxFailures.set(entry.module, String(error))
    }
  }

  const project = virtualProject(offers, compilerOptions())
  const errors = compilerDiagnostics(project)
  const linter = mechanicalLint(ROOT, project)
  const reviewed = []
  for (const entry of responses) {
    const destination = resolve(ROOT, entry.output_path)
    const source = offers.get(destination)
    const syntax = syntaxFailures.get(entry.module)
    const diagnostics = errors.get(destination) ?? []
    const style =
      source === undefined
        ? []
        : styles(source, entry.input_path, entry.output_path)
    const eslint =
      source === undefined
        ? []
        : await lintMechanicalCandidate(
            linter,
            entry.input_path,
            entry.output_path,
            source,
          )
    reviewed.push({
      module: entry.module,
      syntax,
      diagnostics,
      style,
      eslint,
      source,
    })
  }

  writeFileSync(output, JSON.stringify(reviewed, null, 2) + '\n')
}

const [, , input, output] = process.argv
if (!input || !output) {
  throw new Error(
    'Usage: review-typescript-offers.mts OFFERS.json RESULTS.json',
  )
}

await review(input, output)
