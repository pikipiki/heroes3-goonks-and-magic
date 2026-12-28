import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'node:fs'
import { basename, join } from 'node:path'
import typescript from './node_modules/typescript/lib/typescript.js'
import { structureProblems } from './code-structure.mts'
import { readabilityProblems } from './readability.mts'
import { z } from 'zod'

import type { Node } from './node_modules/typescript/lib/typescript.js'

const NAME = /^tests\/quality\/[a-z\d.-]+\.test\.mjs$/u
const BANNED = new Set([
  typescript.SyntaxKind.AnyKeyword,
  typescript.SyntaxKind.AsExpression,
  typescript.SyntaxKind.TypeAssertionExpression,
  typescript.SyntaxKind.NonNullExpression,
])
const TRIAL = z.record(
  z.string(),
  z.object({
    original: z.string().regex(NAME),
    imports: z.record(z.string(), z.string()),
    source: z.string(),
  }),
)
const BASELINES = [
  'eslint-suppressions.json',
  'writing-rule-baseline.json',
  'code-structure-baseline.json',
  'readability-baseline.json',
]

function inspect(node: Node): void {
  if (BANNED.has(node.kind)) {
    throw new Error(
      `Prohibited TypeScript syntax: ${typescript.SyntaxKind[node.kind]}`,
    )
  }

  typescript.forEachChild(node, inspect)
}

function moveDebts(original: string, target: string): void {
  for (const filename of BASELINES) {
    const file = join('tests/quality', filename)
    const source = readFileSync(file, 'utf8')
    const lines = source.split('\n').map((line) => {
      const prefix = line.trimStart()
      const matches =
        prefix.startsWith(`"${original}"`) || prefix.startsWith(`"${original} `)

      return matches ? line.replace(original, target) : line
    })
    writeFileSync(file, lines.join('\n'))
  }
}

function checkHistoricalStyle(
  original: string,
  target: string,
  source: string,
): void {
  const checks: ReadonlyArray<
    readonly [string, (source: string, filePath: string) => string[]]
  > = [
    ['code-structure-baseline.json', structureProblems],
    ['readability-baseline.json', readabilityProblems],
  ]
  for (const [filename, problems] of checks) {
    const reference: unknown = JSON.parse(
      readFileSync(join('tests/quality', filename), 'utf8'),
    )
    const allowed = z
      .record(z.string(), z.number().int().nonnegative())
      .parse(reference)
    const counts = Map.groupBy(problems(source, target), (rule) => rule)
    for (const [rule, occurrences] of counts) {
      const limit = allowed[`${original} ${rule}`] ?? 0
      if (occurrences.length > limit) {
        throw new Error(
          `The rename adds ${rule} on ${target}: ${occurrences.length} versus ${limit}`,
        )
      }
    }
  }
}

function run(
  binary: string,
  args: readonly string[],
  directory = process.cwd(),
): void {
  execFileSync(binary, args, { cwd: directory, stdio: 'inherit' })
}

function testOne(pathname: string, report: string): void {
  const relative = basename(pathname)
  run('pnpm', [
    '--dir',
    'tests/quality',
    'exec',
    'vitest',
    'run',
    relative,
    '--maxWorkers=2',
    '--reporter=json',
    `--outputFile=${report}`,
  ])
}

const name = process.env['PILOT_CASE'] ?? ''
const temporary = process.env['RUNNER_TEMP'] ?? ''
const entry = TRIAL.parse(
  JSON.parse(readFileSync('.github/p09-pilot.json', 'utf8')),
)[name]
if (!entry || !temporary) {
  throw new Error('Missing pilot module or runner directory')
}

const { original, source, imports } = entry
const target = original.replace(/\.mjs$/u, '.mts')
const proof = join(temporary, 'p09-pilot')
const candidate = join(proof, basename(target))
const previous = join(proof, basename(original))
const before = join(proof, 'before.json')
const after = join(proof, 'after.json')
if (existsSync(target) || /\/\/\s*@ts-/u.test(source)) {
  throw new Error(
    'Candidate path is occupied or candidate contains a TypeScript directive',
  )
}

inspect(
  typescript.createSourceFile(target, source, typescript.ScriptTarget.Latest),
)
mkdirSync(proof, { recursive: true })
writeFileSync(candidate, source)
writeFileSync(previous, readFileSync(original))
process.env['GOONK_ERASURE_IMPORTS'] = JSON.stringify(imports)
const verifier = 'tests/quality/check-erased-module.mts'
run(process.execPath, [verifier, previous, candidate])
testOne(original, before)
renameSync(original, target)
writeFileSync(target, source)
moveDebts(original, target)
checkHistoricalStyle(original, target, source)
run('pnpm', [
  '--dir',
  'tests/quality',
  'exec',
  'tsc',
  '--noEmit',
  '-p',
  '../../tsconfig.quality.json',
])
run(process.execPath, [
  'tests/quality/node_modules/eslint/bin/eslint.js',
  '--config',
  'tests/quality/eslint.config.mjs',
  '--suppressions-location',
  'tests/quality/eslint-suppressions.json',
  '--max-warnings',
  '0',
  target,
])
testOne(target, after)
run(process.execPath, [verifier, previous, candidate, before, after])
