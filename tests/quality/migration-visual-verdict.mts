import { createHash } from 'node:crypto'

import {
  PLANNER,
  INSPECTION,
  inspectionLayout,
  plannerLayout,
} from './migration-visual-planning.mts'

export const VISUAL_REPORT = 'tests/quality/visual/report.mts'
const DEPENDENCY_MAP = 'tests/quality/visual/dependency-map.mts'
const MAP_DIGEST =
  '278f511fe415dd3b70cfad3496f3443b7adbd5de1cf1a5d6dec4e50288f80e1d'
const IMAGE_GUARD = [
  'const IMAGE_FIELDS = z.tuple([',
  "z.string(), z.enum(['chromium', 'webkit']),",
  "z.string(), z.enum(['fr', 'en']), z.string(),",
  '])',
  '',
].join('\n')
const IMPACT = 'tests/quality/visual/ci-impact.mts'
const IMPACT_DIGEST =
  '0224f6261796fc39fffd4bc9d96164e6de131c9ee0d0f27406cc98a07e0cac65'
const DEPENDENCIES = [
  "import { z } from 'zod'",
  'const DEPENDENCIES = z.looseObject({',
  'files: z.array(z.string()), tokens: z.array(z.string()),',
  '})',
  '',
].join('\n')
const RECORD_READ = "JSON.parse(readFileSync(join(baselineDir, file), 'utf8'))"
const WORKSPACE = 'tests/quality/visual/workspace.mts'
const WORKSPACE_DIGEST =
  '0d14a9e8667bc19eda59ded95b0e8d488df351790ca3f77e1e2cba96cf32611c'
const PACKAGE_IMPORT = [
  "import { z } from 'zod'",
  'const PACKAGE = z.object({ version: z.string() })',
  '',
].join('\n')
const AFTER_READ = [
  'existsSync(join(root, path))',
  "        ? readFileSync(join(root, path), 'utf8')",
  '        : null',
].join('\n')
const LOCAL_READ = [
  'function workingTreeFile(root, path) {',
  'return ' + AFTER_READ,
  '}',
  '',
].join('\n')
const RUNNER = 'tests/quality/visual/runner.mts'
const RUNNER_DIGEST =
  '9df9071544ff1e6ffb62df0246b6a89f28d9fd84c8471ebd40f9c050a931b582'
const RUNNER_IMPORT =
  "import { completedAttempt, comparisonReport, failureStack, runnerQueue } from './runner-schema.mts'"
const COMPARISON_READ = [
  'JSON.parse(',
  "      readFileSync(job.comparison, 'utf8'),",
  '    )',
].join('\n')
const QUEUE_STORE = 'tests/quality/visual/queue-store.mts'
const QUEUE_DIGEST =
  '4c41e9f55e9b473483388b46c458dc44894296c96adcfe721b78b2bcd8192f9a'
const QUEUE_READ = "JSON.parse(readFileSync(queuePath(runDir), 'utf8'))"
const QUEUE_IMPORT = "import { storedQueue } from './queue-schema.mts'"
const PROBE = "return error.code === 'EPERM'"
const CHECKED_PROBE = [
  "if (typeof error !== 'object' || error === null) { return false }",
  "return 'code' in error && error.code === 'EPERM'",
].join('\n')
const PIXEL_TEST = 'tests/quality/visual-pixel-tolerance.test.mts'
const PIXEL_DIGEST =
  '9e16de9fa0395f690c037f0705155964812a46a49d8f24c3f2e0f571f527102b'
const ORIGINAL_DIGEST =
  '4c203dddb9a4a227bf3d2ecd1fedbd74ebe7a43e4db75bdd23f120ed090733ae'
const REQUIRED_IMPORT =
  "import { required } from '../../../src/browser/required-value.mts'\n"
const PENDING = "count('pending') + count('running')"
const ORIGINAL_CHOICE = [
  '? ' + PENDING,
  "        ? 'incomplet'",
  "        : 'échec'",
].join('\n')
const VERDICT_FUNCTION = [
  'function blockingVerdict(count) {',
  '  return ' + PENDING + " ? 'incomplet' : 'échec'",
  '}',
  '',
].join('\n')

export function lockedVisualLayout(target: string): boolean {
  const visual = target === VISUAL_REPORT || target === PIXEL_TEST

  const execution = target === QUEUE_STORE || target === RUNNER

  const known = visual || execution

  const dependency = target === DEPENDENCY_MAP || target === WORKSPACE

  const report = known || dependency

  const inspection = target === IMPACT || target === INSPECTION

  const reports = report || inspection

  return reports || target === PLANNER
}

function mapLayout(source: string): string {
  const validated = source.replace(
    'export const visualPath',
    IMAGE_GUARD + 'export const visualPath',
  )
  const parsed = validated.replace(
    'width] = match',
    'width] = IMAGE_FIELDS.parse(match)',
  )
  const index = parsed.replace(
    'return indexes[kind].get(value)',
    "return required(indexes[kind].get(value), 'dictionary index')",
  )
  const files = index.replace(
    'map.dictionary.files[index]',
    "required(map.dictionary.files[index], 'file')",
  )
  const tokens = files.replace(
    'map.dictionary.tokens[index]',
    "required(map.dictionary.tokens[index], 'token')",
  )

  const options = tokens.replace(
    'analyzeImpact({ map, changes, inventory, tooling }) {',
    'analyzeImpact(options) {\n  const { map, changes, inventory, tooling } = options\n',
  )

  return "import { z } from 'zod'\n" + REQUIRED_IMPORT + options
}

function runnerLayout(source: string): string {
  const declaration = 'export function classifyFailure'
  const imports = source.replace(
    declaration,
    RUNNER_IMPORT + '\n' + declaration,
  )
  const queue = imports.replaceAll(
    'readQueue(runDir)',
    'runnerQueue(readQueue(runDir))',
  )
  const comparison = queue.replace(
    COMPARISON_READ,
    'comparisonReport(' + COMPARISON_READ + ')',
  )
  const failed = comparison.replace('error.stack', 'failureStack(error)')
  const history = failed.replace(
    'job.history.push(entry)',
    'job.history.push(completedAttempt(entry))',
  )

  return history.replace(
    'Date.now() - startedAt',
    'Date.now() - startedAt.valueOf()',
  )
}

function queueLayout(source: string): string {
  const validated = source.replace(
    QUEUE_READ,
    'storedQueue(' + QUEUE_READ + ')',
  )
  const probe = validated.replace(PROBE, CHECKED_PROBE)

  return probe.replace(
    'export const terminal',
    QUEUE_IMPORT + '\nexport const terminal',
  )
}

function pixelLayout(source: string): string {
  const edge = source.replace(
    'column < 3 ? dark : column === 3 ? middle : light',
    '{ if (column < 3) { return dark } return column === 3 ? middle : light }',
  )

  return edge.replace(
    'column === 2 ? light : row < 2 ? middle : dark',
    '{ if (column === 2) { return light } return row < 2 ? middle : dark }',
  )
}

export function visualVerdictLayout(source: string, target: string): string {
  if (!lockedVisualLayout(target)) {
    return source
  }

  const digest = createHash('sha256').update(source).digest('hex')
  if (target === PLANNER) {
    return plannerLayout(source)
  }

  if (target === INSPECTION) {
    return inspectionLayout(source)
  }

  if (target === IMPACT) {
    return digest === IMPACT_DIGEST ? impactLayout(source) : source
  }

  if (target === WORKSPACE) {
    return digest === WORKSPACE_DIGEST ? workspaceLayout(source) : source
  }

  if (target === DEPENDENCY_MAP) {
    return digest === MAP_DIGEST ? mapLayout(source) : source
  }

  if (target === RUNNER) {
    return digest === RUNNER_DIGEST ? runnerLayout(source) : source
  }

  if (target === QUEUE_STORE) {
    return digest === QUEUE_DIGEST ? queueLayout(source) : source
  }

  if (target === PIXEL_TEST) {
    return digest === PIXEL_DIGEST ? pixelLayout(source) : source
  }

  if (digest !== ORIGINAL_DIGEST) {
    return source
  }

  const guarded = source.replace(
    'lines[index].trim()',
    "required(lines[index], 'error line').trim()",
  )
  const choice = guarded.replace(ORIGINAL_CHOICE, '? blockingVerdict(count)')
  const declaration = 'export function analyzeRun'
  const report = choice.replace(declaration, VERDICT_FUNCTION + declaration)

  return REQUIRED_IMPORT + report
}

function workspaceLayout(source: string): string {
  const declaration = 'export function cacheRoot'
  const imports = source.replace(declaration, PACKAGE_IMPORT + declaration)
  const core = imports.replace(
    "require('playwright-core/package.json').version",
    "PACKAGE.parse(require('playwright-core/package.json')).version",
  )
  const quality = core.replace(
    "createRequire(join(root, 'tests/quality/package.json'))(",
    "PACKAGE.parse(createRequire(join(root, 'tests/quality/package.json'))(",
  )
  const versions = quality.replace('    ).version,', '    )).version,')
  const files = versions.replace(AFTER_READ, 'workingTreeFile(root, path)')
  const changes = 'export function fileChanges'

  return files.replace(changes, LOCAL_READ + changes)
}

function impactLayout(source: string): string {
  const declaration = 'export const baselineShaFile'
  const imports = source.replace(declaration, DEPENDENCIES + declaration)
  const record = imports.replace(
    RECORD_READ,
    'DEPENDENCIES.parse(' + RECORD_READ + ')',
  )
  const format = record.replace(
    'format.widths',
    "required(format, 'capture format').widths",
  )
  const inventory = format.replace(
    'screenInventory()[suite]',
    "required(screenInventory()[suite], 'screen suite')",
  )
  const count = inventory.replace(
    'inventory[suite].length',
    "required(inventory[suite], 'screen inventory').length",
  )

  return REQUIRED_IMPORT + count
}
