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
import { copyRequiredValueForFixture } from './git-rename-test-fixtures.mts'

const sourceRoot = fileURLToPath(new URL('../..', import.meta.url))
const quality = 'tests/quality/'

function cleanEnvironment() {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')),
  )

  delete env.NODE_V8_COVERAGE
  env.GIT_CONFIG_NOSYSTEM = '1'
  env.GIT_CONFIG_GLOBAL = '/dev/null'
  env.GIT_AUTHOR_NAME = env.GIT_COMMITTER_NAME = 'Fixture'
  env.GIT_AUTHOR_EMAIL = env.GIT_COMMITTER_EMAIL = 'fixture@example.invalid'

  return env
}

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex')
}

function put(root, path, text) {
  const filename = join(root, path)

  mkdirSync(dirname(filename), { recursive: true })
  writeFileSync(filename, text)
}

function git(root, ...args) {
  const result = spawnSync('git', ['-c', 'core.hooksPath=/dev/null', ...args], {
    cwd: root,
    env: cleanEnvironment(),
    encoding: 'utf8',
    timeout: 5000,
  })

  expect(result.status, result.stderr).toBe(0)

  return result.stdout.trim()
}

function commit(root) {
  git(root, 'add', '--all')
  git(root, 'commit', '--no-gpg-sign', '-m', 'fixture')

  return git(root, 'rev-parse', 'HEAD')
}

function withFixture(kind, run) {
  const sourcePaths =
    kind === 'format'
      ? [
          'prettier.config.mts',
          `${quality}git-quality.mjs`,
          `${quality}check-format.mts`,
        ]
      : [`${quality}coverage-inventory.mjs`, `${quality}verify-coverage.mjs`]
  const directory = mkdtempSync(join(tmpdir(), 'quality-cli-fixture-'))

  try {
    const root = join(directory, 'repo')
    const temporary = join(directory, 'temporary')

    mkdirSync(temporary)

    const files = []

    for (const projectPath of sourcePaths) {
      const target = join(root, projectPath)

      put(root, projectPath, readFileSync(join(sourceRoot, projectPath)))
      files.push({
        projectPath,
        fixtureUrl: pathToFileURL(realpathSync(target)).href,
        sha256: sha256(readFileSync(target)),
      })
    }

    copyRequiredValueForFixture(sourceRoot, root, kind === 'format')

    symlinkSync(
      join(sourceRoot, quality, 'node_modules'),
      join(root, quality, 'node_modules'),
      'dir',
    )
    put(root, '.gitignore', 'node_modules/\n')
    git(root, 'init', '-q')

    return run({ root, temporary, files })
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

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

    expect(sha256(bytes)).toBe(file.sha256)

    put(invocation, snapshotPath, bytes)

    return { ...file, snapshotPath }
  }

  const snapshots = files.map((file) =>
    snapshot(file, `sources/${file.projectPath}`),
  )
  const generated = join(root, quality, 'covered-modules.mts')
  const ignored = []

  if (existsSync(generated)) {
    const fixtureUrl = pathToFileURL(realpathSync(generated)).href
    const digest = sha256(readFileSync(generated))

    ignored.push(
      snapshot({ fixtureUrl, sha256: digest }, 'ignored/covered-modules.mts'),
    )
  }

  writeFileSync(
    join(invocation, 'source-map.json'),
    JSON.stringify({ version: 1, files: snapshots, ignored }, null, 2),
  )
  env.NODE_V8_COVERAGE = coverage

  return [...snapshots, ...ignored]
}

function runCli(fixture, script, args = []) {
  const env = cleanEnvironment()

  env.TMPDIR = fixture.temporary

  const captured = enableChildCoverage(env, fixture)
  const result = spawnSync(
    process.execPath,
    [join(fixture.root, quality, script), ...args],
    {
      cwd: fixture.root,
      env,
      encoding: 'utf8',
      timeout: 20000,
    },
  )

  expect(result.error).toBeUndefined()

  for (const file of captured)
    expect(sha256(readFileSync(fileURLToPath(file.fixtureUrl)))).toBe(
      file.sha256,
    )

  return result
}

test('format gate accepts staged formatted additions and preserves only prior formatting debt', () => {
  withFixture('format', (fixture) => {
    const { root } = fixture

    put(root, 'src/legacy.mjs', 'export const legacy="old";\n')
    commit(root)
    put(root, 'src/legacy.mjs', 'export const legacy="new";\n')
    put(root, 'src/clean.mjs', 'export const clean = 1\n')
    put(root, 'src/clean.css', 'a {\n  color: red;\n}\n')
    put(root, 'src/notes.txt', 'ignored by formatting check\n')
    git(root, 'add', 'src')
    put(root, 'src/clean.mjs', 'export const clean=1;\n')

    const result = runCli(fixture, 'check-format.mts')

    expect(result.status, result.stderr).toBe(0)
  })
})

test('format gate rejects new staged debt and regression of a formatted file', () => {
  withFixture('format', (fixture) => {
    const { root } = fixture

    put(root, 'src/existing.mjs', 'export const existing = 1\n')
    commit(root)
    put(root, 'src/existing.mjs', 'export const existing=2;\n')
    put(root, 'src/new.mjs', 'export const newer=1;\n')
    git(root, 'add', 'src')
    put(root, 'src/new.mjs', 'export const newer = 1\n')

    const result = runCli(fixture, 'check-format.mts')

    expect(result.status).toBe(1)
    expect(result.stderr).toContain('Prettier: src/existing.mjs')
    expect(result.stderr).toContain('Prettier: src/new.mjs')
    expect(result.stderr).toContain('Format the listed paths')
  })
})

test('format gate supports explicit commit comparison and an all-zero base fallback', () => {
  withFixture('format', (fixture) => {
    const { root } = fixture
    const base = commit(root)

    put(root, 'src/new.mjs', 'export const newer=1;\n')
    commit(root)

    for (const sha of [base, '0'.repeat(40)]) {
      const result = runCli(fixture, 'check-format.mts', ['--base', sha])

      expect(result.status).toBe(1)
      expect(result.stderr).toContain('Prettier: src/new.mjs')
    }

    put(root, 'src/new.mjs', 'export const newer = 1\n')
    commit(root)

    const result = runCli(fixture, 'check-format.mts', ['--base', base])

    expect(result.status, result.stderr).toBe(0)

    for (const args of [
      ['--base'],
      ['--invalid', 'a'.repeat(40)],
      ['--base', 'not-a-sha'],
    ]) {
      const result = runCli(fixture, 'check-format.mts', args)

      expect(result.status).toBe(1)
      expect(result.stderr).toContain('Usage: node check-format.mjs')
    }
  })
})

const inventory = 'docs/typescript-migration/inventory-baseline.csv'
const inventoryHeader = 'path,extension,area,sha256,bytes,disposition\n'

function row(path, text) {
  return `${path},mjs,${path.split('/')[0]},${sha256(text)},${Buffer.byteLength(text)},active_source\n`
}

function makeInventoryExample(root) {
  const sources = {
    'scripts/complete.mjs': 'export const complete = 5\n',
    'src/partial.mjs':
      'export function choose(flag) { if (flag) return 1; return 0 }\n',
    'web/unused.mjs': 'export const unused = 2\n',
  }
  let csv = inventoryHeader

  for (const [path, content] of Object.entries(sources)) {
    const stored = path.startsWith('web/') ? `generated/${path}` : path

    put(root, stored, content)
    csv += row(path, content)
  }

  put(root, inventory, csv + 'notes.txt,txt,docs,unused,1,archive\n')
  put(
    root,
    `${quality}covered-modules.mts`,
    "export const coveredModules = ['scripts/complete.mjs', 'generated/web/unused.mjs']\n",
  )
  put(
    root,
    `${quality}vitest.config.mts`,
    "import { defineConfig } from 'vitest/config'\nexport default defineConfig({test:{include:['tests/quality/fixture.test.mjs'],coverage:{provider:'v8',reporter:['json-summary']}}})\n",
  )
  put(
    root,
    `${quality}fixture.test.mjs`,
    "import { expect, test } from 'vitest'\nimport { complete } from '../../scripts/complete.mjs'\nimport { choose } from '../../src/partial.mjs'\nimport { unused } from '../../generated/web/unused.mjs'\ntest('fixture',()=>{expect(complete).toBe(5);expect(choose(true)).toBe(1);expect(unused).toBe(2)})\n",
  )
}

test('coverage inventory builds its actual report from real tiny fixture coverage', () => {
  withFixture('inventory', (fixture) => {
    makeInventoryExample(fixture.root)

    const revision = commit(fixture.root)
    const result = runCli(fixture, 'coverage-inventory.mjs')

    expect(result.status, result.stderr).toBe(0)

    const reportPath = /G0 inventory report: (.+)/u.exec(result.stdout)[1]
    const report = JSON.parse(readFileSync(reportPath, 'utf8'))

    expect(report.revision).toBe(revision)
    expect(report.worktree).toBe('')
    expect(report.scopes.scripts.incomplete).toEqual([])
    expect(report.scopes.scripts.totals.lines.covered).toBe(
      report.scopes.scripts.totals.lines.total,
    )
    expect(report.scopes.src.incomplete.map(({ file }) => file)).toEqual([
      'src/partial.mjs',
    ])
    expect(report.scopes.web.incomplete).toEqual([])
    expect(report.scopes['work/browser-tests'].fileCount).toBe(0)
  })
})

test('coverage inventory rejects wrong CSV columns and invalid active source fields', () => {
  withFixture('inventory', (fixture) => {
    put(
      fixture.root,
      `${quality}covered-modules.mts`,
      'export const coveredModules = []\n',
    )
    put(fixture.root, inventory, 'invalid,header\n')

    expect(runCli(fixture, 'coverage-inventory.mjs').stderr).toContain(
      'Unrecognized G0 inventory columns',
    )

    const malformed = [
      'bad path.mjs,mjs,src,digest,1,active_source',
      'src/file.mjs,,src,digest,1,active_source',
      'src/file.mjs,mjs,,digest,1,active_source',
      'src/file.mjs,mjs,src,,1,active_source',
      'src/file.mjs,mjs,src,digest,,active_source',
      'src/file.mjs,mjs,src,digest,1,wrong,active_source',
    ]

    for (const entry of malformed) {
      put(fixture.root, inventory, inventoryHeader + entry + '\n')

      const result = runCli(fixture, 'coverage-inventory.mjs')

      expect(result.status).toBe(1)
      expect(result.stderr).toContain('Invalid active source entry')
    }
  })
})

test('coverage inventory rejects a stale inventory entry with no real measurement', () => {
  withFixture('inventory', (fixture) => {
    makeInventoryExample(fixture.root)

    const path = 'web/vanished.mjs'
    const content = 'export const vanished = 3\n'

    put(fixture.root, path, content)

    const currentCsv = readFileSync(join(fixture.root, inventory), 'utf8')

    put(fixture.root, inventory, currentCsv + row(path, content))
    commit(fixture.root)
    rmSync(join(fixture.root, path))

    const result = runCli(fixture, 'coverage-inventory.mjs')

    expect(result.status).toBe(1)
    expect(result.stderr).toContain(`No coverage measurement for ${path}`)
  })
})
