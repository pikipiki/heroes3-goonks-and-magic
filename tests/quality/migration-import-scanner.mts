import { createHash } from 'node:crypto'

import {
  JOURNEY_FIXTURE,
  journeyFixtureLayout,
} from './migration-journey-layout.mts'

const SIGNAL_TARGET = 'tests/quality/browser-signals.mts'
const SIGNAL_DIGEST =
  'b85be3a00e554b6cdbaf728e7b0b64b467faef0a83bbee0dddc069241b88213f'
const TARGET = 'tools/migration-harness/import-guard-ast.mts'
const ORIGINAL =
  '5d154b2edc2e5c38e837379956db41fb76fd12d5ea78ae86c81a28c637fa29ba'
const IMPORTS = [
  "import { isCompiler } from './import-guard-compiler.mts'",
  "import { required } from '../../src/browser/required-value.mts'",
  '',
].join('\n')
const PARSE = 'const source = ts.createSourceFile('
const DIAGNOSTICS = 'if (source.parseDiagnostics.length)'
const CHECK_COMPILER =
  "if (!isCompiler(ts)) { reject('invalid TypeScript scanner') }\n"
const CHECK_DIAGNOSTICS = [
  "if (!('parseDiagnostics' in source) || !Array.isArray(source.parseDiagnostics)) {",
  "reject('missing parser diagnostics')",
  '}',
  '',
].join('\n')

export function lockedImportScanner(target: string): boolean {
  const scanner = target === TARGET || target === SIGNAL_TARGET

  return scanner || target === JOURNEY_FIXTURE
}

export function importScannerLayout(source: string, target: string): string {
  if (!lockedImportScanner(target)) {
    return source
  }

  if (target === JOURNEY_FIXTURE) {
    return journeyFixtureLayout(source, target)
  }

  const digest = createHash('sha256').update(source).digest('hex')
  if (target === SIGNAL_TARGET) {
    return digest === SIGNAL_DIGEST ? signalChecks(source) : source
  }

  if (digest !== ORIGINAL) {
    return source
  }

  const pending = source.replace(
    'pending.pop()',
    "required(pending.pop(), 'pending node')",
  )
  const parsed = pending.replace(PARSE, CHECK_COMPILER + PARSE)
  const checked = parsed.replace(DIAGNOSTICS, CHECK_DIAGNOSTICS + DIAGNOSTICS)

  return IMPORTS + checked.replace(/\bts\b/gu, 'compiler')
}

function signalChecks(source: string): string {
  const checked = source
    .replaceAll(
      'export const signalBaseline',
      "import {z} from 'zod'\nimport {required} from '../../src/browser/required-value.mts'\nconst countsSchema = z.record(z.string(), z.number())\nconst registrySchema = z.record(z.string(),z.object({javascriptPredecessor:z.string().optional()}))\nconst referenceSchema = z.record(z.string(),z.unknown())\nexport const signalBaseline",
    )
    .replaceAll(
      'Object.entries(registry)',
      'Object.entries(registrySchema.parse(registry))',
    )
    .replaceAll(
      "const reference = JSON.parse(git(['show', `${base}:${baseline}`]))",
      "const reference = referenceSchema.parse(JSON.parse(git(['show', `${base}:${baseline}`])))",
    )
    .replaceAll(
      'if (inheritedRules) {',
      'if (inheritedRules) {\n let inherited = countsSchema.parse(projected)',
    )
    .replaceAll(
      'projected = inheritedStyleBaseline(projected,',
      'inherited = inheritedStyleBaseline(inherited,',
    )
    .replaceAll(
      '    }\n  }\n\n  return projected',
      '    }\n    projected = inherited\n  }\n\n  return projected',
    )
    .replaceAll(
      'signalModule.test(node.source.value)',
      'signalModule.test(String(node.source.value))',
    )
    .replaceAll(
      "JSON.parse(readFileSync(repository + baseline, 'utf8'))",
      "countsSchema.parse(JSON.parse(readFileSync(repository + baseline, 'utf8')))",
    )
    .replaceAll(
      'const previous = previousReference(baseline, base, inheritedRules, renames)',
      'const previous = countsSchema.optional().parse(previousReference(baseline, base, inheritedRules, renames))',
    )
    .replaceAll(
      "key.split(' ')[0]",
      "required(key.split(' ')[0], 'baseline path')",
    )

  return checked
}
