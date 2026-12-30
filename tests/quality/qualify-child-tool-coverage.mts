import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { z as schema } from 'zod'

const ROOT = process.cwd()
const MERGE_CLI =
  'tools/migration-harness/child-coverage-merge/merge-actual-cli.mjs'
const STAGED = 'tests/quality/check-staged-lint.mjs'
const GIT_QUALITY = 'tests/quality/git-quality.mjs'
const LINT = 'tests/quality/lint.mjs'
const TARGETS = [STAGED, GIT_QUALITY, LINT]
const TARGET_SET = new Set(TARGETS)
const RAW_REPORT = /^coverage-\d+-\d+-\d+\.json$/u
const INVOCATION = /^invocation-[a-zA-Z0-9_-]+$/u

const COPY = schema.object({
  projectPath: schema.string(),
  fixtureUrl: schema.string(),
  sha256: schema.string().regex(/^[0-9a-f]{64}$/u),
  snapshotPath: schema.string(),
})
const COPIES = schema.object({
  version: schema.literal(1),
  files: schema.array(COPY),
})
const RAW_COVERAGE = schema.looseObject({
  result: schema.array(schema.looseObject({ url: schema.string() })),
  'source-map-cache': schema
    .record(schema.string(), schema.unknown())
    .optional(),
})
const UNIT = schema.record(
  schema.string(),
  schema.looseObject({ path: schema.string() }),
)

function readJson(filename: string): unknown {
  return JSON.parse(readFileSync(filename, 'utf8'))
}

function writeJson(filename: string, value: unknown): void {
  writeFileSync(filename, JSON.stringify(value) + '\n', { flag: 'wx' })
}

function fingerprint(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex')
}

function retainSources(
  origin: string,
  destination: string,
  copies: readonly schema.infer<typeof COPY>[],
): void {
  for (const copy of copies) {
    const expected = 'sources/' + copy.projectPath
    if (copy.snapshotPath !== expected) {
      throw new Error('Invalid source snapshot path: ' + copy.projectPath)
    }

    const snapshot = readFileSync(join(origin, expected))
    const canonical = readFileSync(join(ROOT, copy.projectPath))
    const sameSource = canonical.equals(snapshot)
    const sameFingerprint = fingerprint(snapshot) === copy.sha256
    if (!sameSource || !sameFingerprint) {
      throw new Error('Native source changed: ' + copy.projectPath)
    }

    const output = join(destination, expected)
    mkdirSync(dirname(output), { recursive: true })
    writeFileSync(output, snapshot, { flag: 'wx' })
  }
}

function boundReports(
  original: string,
  destination: string,
  copies: readonly schema.infer<typeof COPY>[],
): schema.infer<typeof COPY>[] {
  const relevant = new Set(copies.map(({ fixtureUrl }) => fixtureUrl))
  const observed = new Set<string>()
  for (const filename of readdirSync(original)) {
    if (!RAW_REPORT.test(filename)) {
      continue
    }

    const document = RAW_COVERAGE.parse(readJson(join(original, filename)))
    const instruments = document.result.filter(({ url: instrumentUrl }) =>
      relevant.has(instrumentUrl),
    )
    if (instruments.length === 0) {
      continue
    }

    const mapped = document['source-map-cache'] ?? {}
    for (const { url: instrumentUrl } of instruments) {
      if (Object.hasOwn(mapped, instrumentUrl)) {
        throw new Error('Unexpected native source map for ' + instrumentUrl)
      }

      observed.add(instrumentUrl)
    }

    mkdirSync(destination, { recursive: true })
    writeJson(join(destination, filename), { result: instruments })
  }

  return copies.filter(({ fixtureUrl }) => observed.has(fixtureUrl))
}

function projectInvocation(origin: string, destination: string): void {
  const sourceMap = COPIES.parse(readJson(join(origin, 'source-map.json')))
  const formatRun = sourceMap.files.some(
    ({ projectPath }) => projectPath === 'tests/quality/check-format.mts',
  )
  if (formatRun) {
    return
  }

  const selected = sourceMap.files.filter(({ projectPath }) =>
    TARGET_SET.has(projectPath),
  )
  const copies = boundReports(
    join(origin, 'raw'),
    join(destination, 'raw'),
    selected,
  )
  if (copies.length === 0) {
    return
  }

  retainSources(origin, destination, copies)
  writeJson(join(destination, 'source-map.json'), { version: 1, files: copies })
}

function projectLint(rawFolder: string, destination: string): void {
  const executed = join(rawFolder, 'checkout', LINT)
  const snapshot = readFileSync(executed)
  const current = readFileSync(join(ROOT, LINT))
  if (!snapshot.equals(current)) {
    throw new Error('The lint subprocess executed a different source')
  }

  const fixtureUrl = pathToFileURL(executed).href
  const sha256 = fingerprint(snapshot)
  const snapshotPath = 'sources/' + LINT
  const lint = { projectPath: LINT, fixtureUrl, sha256, snapshotPath }
  const copies = boundReports(rawFolder, join(destination, 'raw'), [lint])
  if (copies.length !== 1) {
    throw new Error('The lint subprocess measurement is missing')
  }

  const output = join(destination, snapshotPath)
  mkdirSync(dirname(output), { recursive: true })
  writeFileSync(output, snapshot, { flag: 'wx' })
  writeJson(join(destination, 'source-map.json'), { version: 1, files: copies })
}

const [, , candidate, captured, lint, output] = process.argv
const inputMissing = !candidate || !captured
const outputMissing = !lint || !output
if (inputMissing || outputMissing) {
  throw new Error(
    'Expected the unit report, CLI captures, lint captures and output directory',
  )
}

const reports = resolve(output)
mkdirSync(reports)
const unit = UNIT.parse(readJson(candidate))
const subset = Object.fromEntries(
  TARGETS.map((target) => {
    const path = join(ROOT, target)
    const measured = unit[path]
    if (measured?.path !== path) {
      throw new Error('The exact unit map is missing for ' + target)
    }

    return [path, measured]
  }),
)
const unitPath = join(reports, 'unit.json')
writeJson(unitPath, subset)
const projected = join(reports, 'captures')
mkdirSync(projected)
for (const name of readdirSync(captured)) {
  if (!INVOCATION.test(name)) {
    throw new Error('Unexpected CLI capture directory: ' + name)
  }

  projectInvocation(join(captured, name), join(projected, name))
}

projectLint(resolve(lint), join(projected, 'invocation-lint'))
const merged = join(reports, 'merged')
execFileSync(
  process.execPath,
  [MERGE_CLI, ROOT, unitPath, projected, merged, ...TARGETS],
  {
    stdio: 'inherit',
  },
)
