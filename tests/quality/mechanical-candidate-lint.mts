import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import typescriptPlugin from '@typescript-eslint/eslint-plugin'
import { TSESLint } from '@typescript-eslint/utils'
import { z as schema } from 'zod'
import { structureMessages } from './code-structure.mts'
import { inheritedStyleBaseline } from './migration-style.mts'
import { readabilityMessages } from './readability.mts'
import { writingProblems } from './writing-rules.mjs'

import type { Program } from 'typescript'

import type {
  LintBaseline,
  MechanicalLint,
} from './mechanical-candidate-lint.types.mts'

const QUALITY = 'tests/quality/'
const ESLINT_BASELINE = schema.record(
  schema.string(),
  schema.record(schema.string(), schema.object({ count: schema.int() })),
)
const RULE_BASELINE = schema.record(schema.string(), schema.int())
const QUALITY_MODULE = /^(?:tests\/quality\/|src\/).*\.(?:mts|tsx?)$/u
const WRITING_EXCLUSION = /\.(?:d|test|stories)\.(?:mts|tsx?)$/u

function readBaseline(root: string, name: string): unknown {
  const path = join(root, QUALITY, name + '.json')

  return JSON.parse(readFileSync(path, 'utf8'))
}

export function mechanicalLint(root: string, project: Program): MechanicalLint {
  const eslint = new TSESLint.ESLint({
    cwd: root,
    overrideConfigFile: join(root, QUALITY, 'eslint.config.mjs'),
    overrideConfig: [
      {
        files: ['**/*.{cts,mts,ts,tsx}'],
        plugins: { '@typescript-eslint': typescriptPlugin },
        rules: {
          '@typescript-eslint/no-unsafe-argument': 'error',
          '@typescript-eslint/no-unsafe-assignment': 'error',
          '@typescript-eslint/no-unsafe-call': 'error',
          '@typescript-eslint/no-unsafe-member-access': 'error',
          '@typescript-eslint/no-unsafe-return': 'error',
        },
      },
      {
        languageOptions: {
          parserOptions: { programs: [project], project: false },
        },
      },
    ],
  })
  const baseline = {
    eslint: ESLINT_BASELINE.parse(readBaseline(root, 'eslint-suppressions')),
    writing: RULE_BASELINE.parse(readBaseline(root, 'writing-rule-baseline')),
    structure: RULE_BASELINE.parse(
      readBaseline(root, 'code-structure-baseline'),
    ),
    readability: RULE_BASELINE.parse(
      readBaseline(root, 'readability-baseline'),
    ),
  }

  return { eslint, baseline }
}

function excessDiagnostics(
  messages: readonly Pick<
    TSESLint.ESLint.LintMessage,
    'ruleId' | 'message' | 'line' | 'column'
  >[],
  allowed: Readonly<Record<string, number>>,
  source: string,
  target: string,
): string[] {
  const groups = Map.groupBy(
    messages,
    ({ ruleId, message }) => ruleId ?? message,
  )
  const diagnostics: string[] = []
  for (const [rule, occurrences] of groups) {
    const baselineKey = source + ' ' + rule
    const historical = allowed[baselineKey] ?? 0
    if (occurrences.length <= historical) {
      continue
    }

    diagnostics.push(
      `${baselineKey}: ${occurrences.length} lint problems, ${historical} allowed`,
    )
    for (const { line, column, message } of occurrences) {
      diagnostics.push(
        `${target}(${line ?? 1},${column ?? 1}): ${rule}: ${message}`,
      )
    }
  }

  return diagnostics
}

function structureDiagnostics(
  baseline: LintBaseline,
  source: string,
  target: string,
  text: string,
  original: string | undefined,
): string[] {
  const readability = readabilityMessages(text, target)
  const failures = excessDiagnostics(
    readability,
    styleAllowance(
      baseline.readability,
      readabilityMessages,
      source,
      target,
      original,
    ),
    source,
    target,
  )
  if (QUALITY_MODULE.test(target)) {
    const structure = structureMessages(text, target)
    failures.push(
      ...excessDiagnostics(
        structure,
        styleAllowance(
          baseline.structure,
          structureMessages,
          source,
          target,
          original,
        ),
        source,
        target,
      ),
    )
    if (!WRITING_EXCLUSION.test(target)) {
      const writing = writingProblems(text, target)
      failures.push(
        ...excessDiagnostics(
          writing,
          styleAllowance(
            baseline.writing,
            writingProblems,
            source,
            target,
            original,
          ),
          source,
          target,
        ),
      )
    }
  }

  return failures
}

function styleAllowance(
  baseline: Readonly<Record<string, number>>,
  messages: (
    text: string,
    path: string,
  ) => readonly Pick<TSESLint.ESLint.LintMessage, 'ruleId'>[],
  source: string,
  target: string,
  original: string | undefined,
): Readonly<Record<string, number>> {
  if (original === undefined) {
    return baseline
  }

  const rules = messages(original, target).map(({ ruleId }) => ruleId)

  return inheritedStyleBaseline(baseline, source, rules)
}

export async function lintMechanicalCandidate(
  lint: MechanicalLint,
  source: string,
  target: string,
  text: string,
  original?: string,
): Promise<string[]> {
  const [results] = await lint.eslint.lintText(text, { filePath: target })
  if (!results) {
    return [target + ': no lint result']
  }

  const allowedRules = lint.baseline.eslint[source] ?? {}
  const pathAllowances = Object.entries(allowedRules).map(
    ([rule, entry]): [string, number] => [source + ' ' + rule, entry.count],
  )
  const historical = Object.fromEntries(pathAllowances)
  const excess = excessDiagnostics(results.messages, historical, source, target)
  const structure = structureDiagnostics(
    lint.baseline,
    source,
    target,
    text,
    original,
  )

  return excess.concat(structure)
}
