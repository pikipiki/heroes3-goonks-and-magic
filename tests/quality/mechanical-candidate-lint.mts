import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { ESLint } from 'eslint'
import { z as schema } from 'zod'
import { structureProblems } from './code-structure.mts'
import { readabilityProblems } from './readability.mts'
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
  const eslint = new ESLint({
    cwd: root,
    overrideConfigFile: join(root, QUALITY, 'eslint.config.mjs'),
    overrideConfig: {
      languageOptions: {
        parserOptions: { programs: [project], project: false },
      },
    },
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

function excessRules(
  rules: readonly string[],
  allowed: Readonly<Record<string, number>>,
  path: string,
): string[] {
  const counts = Map.groupBy(rules, (rule) => path + ' ' + rule)
  const diagnostics: string[] = []
  for (const [ruleKey, occurrences] of counts) {
    const historical = allowed[ruleKey] ?? 0
    if (occurrences.length > historical) {
      diagnostics.push(
        `${ruleKey}: ${occurrences.length} lint problems, ${historical} allowed`,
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
): string[] {
  const readability = readabilityProblems(text, target)
  const failures = excessRules(readability, baseline.readability, source)
  if (QUALITY_MODULE.test(target)) {
    const structure = structureProblems(text, target)
    failures.push(...excessRules(structure, baseline.structure, source))
    if (!WRITING_EXCLUSION.test(target)) {
      const writing = writingProblems(text, target)
      const rules = writing.map(
        ({ ruleId }) => ruleId ?? 'Unknown writing rule',
      )
      failures.push(...excessRules(rules, baseline.writing, source))
    }
  }

  return failures
}

export async function lintMechanicalCandidate(
  lint: MechanicalLint,
  source: string,
  target: string,
  text: string,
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
  const rules = results.messages.map(({ ruleId, message }) => ruleId ?? message)
  const excess = excessRules(rules, historical, source)
  const grouped = Map.groupBy(
    results.messages,
    ({ ruleId, message }) => ruleId ?? message,
  )
  const locations: string[] = []
  for (const [rule, messages] of grouped) {
    if (messages.length <= (allowedRules[rule]?.count ?? 0)) {
      continue
    }

    for (const { line, column, message } of messages) {
      locations.push(`${target}(${line},${column}): ${rule}: ${message}`)
    }
  }

  const structure = structureDiagnostics(lint.baseline, source, target, text)

  return excess.concat(locations, structure)
}
