import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { expect, test } from 'vitest'

const sourceRoot = fileURLToPath(new URL('../..', import.meta.url))
const quality = 'tests/quality/'
const guardDirectory = 'tools/migration-harness/'
const guardSources = [
  'import-guard-cli.mjs',
  'import-guard.mjs',
  'import-guard-ast.mjs',
  'import-guard-paths.mjs',
].map((name) => guardDirectory + name)
const verifier = quality + 'verify-coverage.mjs'
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')

function put(root, path, bytes) {
  const target = join(root, path)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, bytes)
}

function sourceRecord(root, projectPath) {
  const target = join(root, projectPath)
  return {
    projectPath,
    fixtureUrl: pathToFileURL(realpathSync(target)).href,
    sha256: digest(readFileSync(target)),
  }
}

function withFixture(sourcePaths, run) {
  const directory = mkdtempSync(join(tmpdir(), 'quality-cli-fixture-'))
  const root = join(directory, 'repo')
  try {
    const files = sourcePaths.map((projectPath) => {
      put(root, projectPath, readFileSync(join(sourceRoot, projectPath)))
      return sourceRecord(root, projectPath)
    })
    mkdirSync(join(root, quality), { recursive: true })
    symlinkSync(
      join(sourceRoot, quality, 'node_modules'),
      join(root, quality, 'node_modules'),
      'dir',
    )
    return run({ root, files })
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

// Same opt-in raw trace and byte-bound manifest schema as quality-cli-fixtures.
function enableChildCoverage(env, { root, files }) {
  const configured = process.env.GOONK_CLI_V8_DIR
  if (!configured) return []
  const destination = resolve(configured)
  mkdirSync(destination, { recursive: true })
  const invocation = mkdtempSync(join(destination, 'invocation-'))
  const coverage = join(invocation, 'raw')
  mkdirSync(coverage)
  const snapshot = (file, snapshotPath) => {
    const bytes = readFileSync(fileURLToPath(file.fixtureUrl))
    expect(digest(bytes)).toBe(file.sha256)
    put(invocation, snapshotPath, bytes)
    return { ...file, snapshotPath }
  }
  const snapshots = files.map((file) =>
    snapshot(file, `sources/${file.projectPath}`),
  )
  const generated = join(root, quality, 'covered-modules.mjs')
  const ignored = []
  if (existsSync(generated)) {
    const { fixtureUrl, sha256 } = sourceRecord(
      root,
      quality + 'covered-modules.mjs',
    )
    ignored.push(
      snapshot({ fixtureUrl, sha256 }, 'ignored/covered-modules.mjs'),
    )
  }
  writeFileSync(
    join(invocation, 'source-map.json'),
    JSON.stringify({ version: 1, files: snapshots, ignored }, null, 2),
  )
  env.NODE_V8_COVERAGE = coverage
  return [...snapshots, ...ignored]
}

function execute(fixture, script, { args = [], input } = {}) {
  const env = { ...process.env }
  delete env.NODE_V8_COVERAGE
  const captured = enableChildCoverage(env, fixture)
  const result = spawnSync(
    process.execPath,
    [join(fixture.root, script), ...args],
    {
      cwd: fixture.root,
      env,
      encoding: 'utf8',
      input,
      timeout: 15000,
    },
  )
  expect(result.error).toBeUndefined()
  for (const file of captured)
    expect(digest(readFileSync(fileURLToPath(file.fixtureUrl)))).toBe(
      file.sha256,
    )
  return result
}

function inputEnvelope() {
  const source = 'src/fixture.mjs'
  const target = 'src/fixture.mts'
  const text = 'import { item } from "pkg"; export const result = item;'
  return {
    manifest: {
      tracked: [source],
      writes: [
        {
          path: target,
          baseline: { path: source, text, sha256: digest(text) },
          allow: [],
        },
      ],
    },
    candidates: [{ path: target, text }],
  }
}

function assertRejected(result) {
  expect(result.status).toBe(1)
  expect(result.stdout).toBe('')
  expect(result.stderr).toBe(
    'candidate import/write-set guard rejected input\n',
  )
}

test('isolated import guard child returns only the approved write fingerprint', () => {
  withFixture(guardSources, (fixture) => {
    const envelope = inputEnvelope()
    const result = execute(fixture, guardSources[0], {
      input: JSON.stringify(envelope),
    })
    const [candidate] = envelope.candidates
    expect(result.status, result.stderr).toBe(0)
    expect(result.stderr).toBe('')
    expect(JSON.parse(result.stdout)).toEqual({
      ok: true,
      files: [
        { path: candidate.path, sha256: digest(candidate.text), imports: 1 },
      ],
    })
  })
})

test('isolated import guard rejects extra or missing envelope keys without source leakage', () => {
  withFixture(guardSources, (fixture) => {
    const { manifest, candidates } = inputEnvelope()
    for (const envelope of [
      { manifest, candidates, marker: 'private fixture value' },
      { marker: 'private fixture value', candidates },
      { manifest, marker: 'private fixture value' },
    ]) {
      assertRejected(
        execute(fixture, guardSources[0], { input: JSON.stringify(envelope) }),
      )
    }
  })
})

test('isolated import guard rejects a byte-bound violation and malformed encoding or JSON', () => {
  withFixture(guardSources, (fixture) => {
    for (const input of [
      Buffer.alloc(8 * 1024 * 1024 + 1, 0x20),
      Buffer.from([0xc3, 0x28]),
      '[invalid',
    ]) {
      assertRejected(execute(fixture, guardSources[0], { input }))
    }
  })
})

function reportFixture(fixture) {
  const path = 'src/fixture.mjs'
  put(fixture.root, path, 'export const fixtureValue = 1\n')
  put(
    fixture.root,
    quality + 'covered-modules.mjs',
    `export const coveredModules = ['${path}']\n`,
  )
  const key = realpathSync(join(fixture.root, path))
  return {
    [key]: {
      lines: { total: 1, covered: 1, pct: 100 },
      statements: { total: 1, covered: 1, pct: 100 },
      functions: { total: 0, covered: 0, pct: 100 },
      branches: { total: 0, covered: 0, pct: 100 },
    },
  }
}

test('verifier child accepts a genuinely empty functions and branches metric but not empty executable lines', () => {
  withFixture([verifier], (fixture) => {
    // Synthetic verifier contract reports: never part of measured coverage or
    // copied into the real repository coverage directory.
    const report = reportFixture(fixture)
    const defaultPath = quality + 'coverage/coverage-summary.json'
    put(fixture.root, defaultPath, JSON.stringify(report))
    const valid = execute(fixture, verifier)
    expect(valid.status, valid.stderr).toBe(0)
    for (const metric of ['lines', 'statements']) {
      const changed = structuredClone(report)
      Object.values(changed)[0][metric] = { total: 0, covered: 0, pct: 100 }
      put(fixture.root, defaultPath, JSON.stringify(changed))
      const invalid = execute(fixture, verifier)
      expect(invalid.status).toBe(1)
      expect(invalid.stderr).toContain(
        `Expected complete, nonempty ${metric} coverage`,
      )
    }
  })
})

test('verifier child rejects absent and inconsistent metrics from an explicit report path', () => {
  withFixture([verifier], (fixture) => {
    const report = reportFixture(fixture)
    const filename = 'fixture-report.json'
    for (const [metric, value] of [
      ['lines', undefined],
      ['branches', { total: 2, covered: 1, pct: 100 }],
      ['functions', { total: 1, covered: 1, pct: 99 }],
    ]) {
      const changed = structuredClone(report)
      Object.values(changed)[0][metric] = value
      put(fixture.root, filename, JSON.stringify(changed))
      const result = execute(fixture, verifier, {
        args: [join(fixture.root, filename)],
      })
      expect(result.status).toBe(1)
      expect(result.stderr).toContain(
        `Expected complete, nonempty ${metric} coverage`,
      )
    }
  })
})
