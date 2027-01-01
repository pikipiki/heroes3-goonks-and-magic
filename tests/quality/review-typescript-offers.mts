import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { parse } from '@typescript-eslint/parser'
import { format, resolveConfig } from 'prettier'
import typescript from 'typescript'
import { z } from 'zod'

import { annotationBlockers } from './deepseek-annotation-screen.mts'
import { erasedModuleDifference } from './check-erased-module.mts'
import { structureMessages } from './code-structure.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'
import {
  screeningGroups,
  typedConsumers,
  withConsumerDiagnostics,
} from './deepseek-typescript-consumers.mts'
import {
  lintMechanicalCandidate,
  mechanicalLint,
} from './mechanical-candidate-lint.mts'
import {
  compilerDiagnostics,
  compilerOptions,
  virtualProject,
} from './mechanical-typescript-project.mts'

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
const COMMENT_DELIMITER_WIDTH = 2

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function suppressedDiagnostic(tree: typescript.SourceFile): string | undefined {
  const { text: source, fileName: file } = tree
  if (!CONTRACT_SUPPRESSION.test(source)) {
    return undefined
  }

  const parsed = parse(source, { comment: true, filePath: file, range: true })
  for (const comment of parsed.comments) {
    const directive = CONTRACT_SUPPRESSION.exec(comment.value)
    if (directive) {
      const offset =
        comment.range[0] + COMMENT_DELIMITER_WIDTH + directive.index
      const { line, character } = tree.getLineAndCharacterOfPosition(offset)

      return `${file}(${line + 1},${character + 1}): directive TypeScript interdite ${directive[0]}`
    }
  }

  return undefined
}

function unsafeSyntax(source: string, file: string): string | undefined {
  const tree = typescript.createSourceFile(
    file,
    source,
    typescript.ScriptTarget.Latest,
    true,
  )
  const suppression = suppressedDiagnostic(tree)
  if (suppression) {
    return suppression
  }

  function forbiddenNode(node: typescript.Node): typescript.Node | undefined {
    if (FORBIDDEN_TYPES.has(node.kind)) {
      return node
    }

    return typescript.forEachChild(node, forbiddenNode)
  }

  const violation = typescript.forEachChild(tree, forbiddenNode)
  if (!violation) {
    return undefined
  }

  const { line, character } = tree.getLineAndCharacterOfPosition(
    violation.getStart(tree),
  )
  const syntax = typescript.SyntaxKind[violation.kind]

  return `${file}(${line + 1},${character + 1}): syntaxe interdite ${syntax}`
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

function formatGuardSpacing(source: string, target: string): string {
  const diagnostics = structureMessages(source, target)
  const missing = diagnostics.filter(
    ({ ruleId }) => ruleId === 'goonk/blankLines',
  )
  const locations = new Set(missing.map(({ line }) => line))
  const lines = source.split('\n')

  return lines
    .flatMap((text, index) => {
      const prior = lines[index - 1]
      const missingBlank = locations.has(index + 1) && prior?.trim()

      return missingBlank ? ['', text] : [text]
    })
    .join('\n')
}

async function candidate(
  entry: z.infer<typeof RESPONSES>[number],
  active: ReadonlySet<string>,
  allowGuards: boolean,
): Promise<string> {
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

  const syntax = unsafeSyntax(offer.text, output)
  if (syntax) {
    throw new Error(syntax)
  }

  const compare = allowGuards
    ? guardedMigrationDifference
    : erasedModuleDifference
  const difference = compare(original, offer.text, output)
  if (difference) {
    throw new Error(difference)
  }

  const config = await resolveConfig(output)
  const formatted = await format(offer.text, { ...config, filepath: output })
  const candidateText = allowGuards
    ? formatGuardSpacing(formatted, output)
    : formatted
  const formattedDifference = compare(original, candidateText, output)
  if (formattedDifference) {
    throw new Error('Après formatage : ' + formattedDifference)
  }

  return candidateText
}

function uniqueOffers(input: string): z.infer<typeof RESPONSES> {
  const responses = RESPONSES.parse(readJson(input))
  const modules = new Set(responses.map(({ module }) => module))
  const destinations = new Set(responses.map(({ output_path }) => output_path))
  if (
    modules.size !== responses.length ||
    destinations.size !== responses.length
  ) {
    throw new Error('Résultats ambigus pour un même module ou chemin')
  }

  return responses
}

async function review(
  input: string,
  output: string,
  allowGuards: boolean,
  screening: boolean,
): Promise<void> {
  const responses = uniqueOffers(input)
  const active = activeFiles()
  const offers = new Map<string, string>()
  const syntaxFailures = new Map<string, string>()
  for (const entry of responses) {
    try {
      const text = await candidate(entry, active, allowGuards)
      offers.set(resolve(ROOT, entry.output_path), text)
    } catch (error) {
      syntaxFailures.set(entry.module, String(error))
    }
  }

  const groups = screeningGroups(offers, screening)
  const reviewed = []
  for (const group of groups) {
    const consumers = typedConsumers(ROOT, group.keys())
    const project = virtualProject(group, compilerOptions(), consumers.keys())
    const errors = withConsumerDiagnostics(
      compilerDiagnostics(project),
      consumers,
    )

    const linter = mechanicalLint(ROOT, project)
    for (const entry of responses) {
      const destination = resolve(ROOT, entry.output_path)
      const failure = group === groups[0] && syntaxFailures.has(entry.module)
      if (!group.has(destination) && !failure) {
        continue
      }

      const source = group.get(destination)
      const syntax = syntaxFailures.get(entry.module)
      const diagnostics = errors.get(destination) ?? []
      const eslint =
        source === undefined
          ? []
          : await lintMechanicalCandidate(
              linter,
              entry.input_path,
              entry.output_path,
              source,
              entry.source,
            )
      const blockers = screening
        ? annotationBlockers(
            entry.input_path,
            diagnostics.length,
            eslint,
            source,
          )
        : undefined

      reviewed.push({
        blockers,
        module: entry.module,
        syntax,
        diagnostics,
        eslint,
        source,
      })
    }
  }

  const records = new Map(reviewed.map((entry) => [entry.module, entry]))
  if (
    records.size !== responses.length ||
    reviewed.length !== responses.length
  ) {
    throw new Error('Résultats absents ou répétés après le préfiltrage')
  }

  const ordered = responses.map(({ module }) => records.get(module))
  writeFileSync(output, JSON.stringify(ordered, null, 2) + '\n')
}

const [, , input, output, mode] = process.argv
const missingPaths = !input || !output
const screening = mode === '--screen-annotations'
const guards = screening || mode === '--guards'
const invalidMode = mode !== undefined && !guards
if (missingPaths || invalidMode) {
  throw new Error(
    'Usage: review-typescript-offers.mts OFFERS.json RESULTS.json [--guards|--screen-annotations]',
  )
}

await review(input, output, guards, screening)
