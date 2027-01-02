import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { expect, test } from 'vitest'
import {
  copyEngineOrders,
  copyRequiredValueForFixture,
  linkFixtureDependencies,
  LINT_FIXTURE_SOURCES,
} from './git-rename-test-fixtures.mts'

const sourceRoot = fileURLToPath(new URL('../..', import.meta.url))
const quality = 'tests/quality/'

const cssSources = ['check-dom-css.mts', 'dom-visibility.mjs'].map(
  (name) => quality + name,
)
const lintSources = ['check-staged-lint.mjs', ...LINT_FIXTURE_SOURCES].map(
  (name) => quality + name,
)
const suppressions = quality + 'eslint-suppressions.json'
const fixedWait = 'goonk/no-fixed-test-wait'
const interaction = 'goonk/no-dom-test-bypass'
const visibility = 'goonk/no-hidden-native-ui'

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

    copyRequiredValueForFixture(sourceRoot, root, sourcePaths === cssSources)
    copyEngineOrders(sourceRoot, root)

    linkFixtureDependencies(sourceRoot, root)

    return run({ root, files })
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

function enableChildCoverage(env, { files }) {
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

  writeFileSync(
    join(invocation, 'source-map.json'),
    JSON.stringify({ version: 1, files: snapshots, ignored: [] }, null, 2),
  )
  env.NODE_V8_COVERAGE = coverage

  return snapshots
}

function gitEnvironment() {
  const env = { ...process.env }

  for (const key of Object.keys(env)) {
    if (key.startsWith('GIT_')) delete env[key]
  }

  return { ...env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' }
}

function execute(fixture, script, { qualityBase } = {}) {
  const env = gitEnvironment()

  delete env.QUALITY_BASE

  if (qualityBase !== undefined) env.QUALITY_BASE = qualityBase

  delete env.NODE_V8_COVERAGE

  const captured = enableChildCoverage(env, fixture)
  const result = spawnSync(process.execPath, [join(fixture.root, script)], {
    cwd: fixture.root,
    env,
    encoding: 'utf8',
    timeout: 15000,
  })

  expect(result.error).toBeUndefined()

  for (const file of captured)
    expect(digest(readFileSync(fileURLToPath(file.fixtureUrl)))).toBe(
      file.sha256,
    )

  return result
}

function git(root, ...args) {
  const result = spawnSync('git', args, {
    cwd: root,
    env: gitEnvironment(),
    encoding: 'utf8',
    timeout: 5000,
  })

  expect(result.error).toBeUndefined()
  expect(result.status, result.stderr).toBe(0)

  return result.stdout.trim()
}

function initialize(root) {
  git(root, 'init', '-q')
  git(root, 'config', 'user.name', 'Fixture')
  git(root, 'config', 'user.email', 'fixture@example.invalid')
  git(root, 'config', 'commit.gpgsign', 'false')
}

function baseline(root, paths) {
  git(root, 'add', '--', ...paths)
  git(root, 'commit', '-qm', 'Fixture baseline')

  return git(root, 'rev-parse', 'HEAD')
}

function assertClean(result) {
  expect(result.status, result.stderr).toBe(0)
  expect(result.stdout).toBe('')
  expect(result.stderr).toBe('')
}

test('CSS CLI differentiates existing, removed, renamed and newly hidden declarations', () => {
  withFixture(cssSources, (fixture) => {
    const { root } = fixture

    initialize(root)
    put(root, 'src/modified.css', '.example { display: none; }\n')
    put(root, 'src/removed.css', '.removed { visibility: hidden; }\n')
    put(root, 'web/old.css', '.renamed { display: none; }\n')

    const qualityBase = baseline(root, ['src', 'web'])

    git(root, 'rm', 'src/removed.css')
    git(root, 'mv', 'web/old.css', 'web/new.css')
    put(root, 'src/modified.css', '.example { display: none; color: red; }\n')
    put(root, 'src/added.css', '.added { color: blue; }\n')
    git(root, 'add', 'src/added.css')
    assertClean(execute(fixture, cssSources[0], { qualityBase }))
    put(root, 'src/added.css', '.added { display: none; }\n')
    put(
      root,
      'src/modified.css',
      '.example { display: none; visibility: hidden; }\n',
    )

    const result = execute(fixture, cssSources[0], { qualityBase })

    expect(result.status).toBe(1)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe(
      'src/added.css:1 .added adds display: none. Remove inactive UI at its source.\n' +
        'src/modified.css:1 .example adds visibility: hidden. Remove inactive UI at its source.\n',
    )
  })
})

test('CSS CLI refuses invalid references and uses the documented historical reference when missing', () => {
  withFixture(cssSources, (fixture) => {
    const { root } = fixture

    initialize(root)
    put(root, 'src/fixture.css', '.example { color: red; }\n')
    baseline(root, ['src'])

    const invalid = execute(fixture, cssSources[0], { qualityBase: 'HEAD' })

    expect(invalid.status).toBe(1)
    expect(invalid.stderr).toContain(
      'QUALITY_BASE requires a full commit hash.',
    )

    for (const qualityBase of [undefined, '0'.repeat(40)]) {
      const missing = execute(fixture, cssSources[0], { qualityBase })

      expect(missing.status).toBe(1)
      expect(missing.stderr).toContain(
        'afb9ebd7158a73516e4f9555b1b73b53fa9bef45',
      )
    }
  })
})

function setSuppressions(root, entries) {
  put(root, suppressions, JSON.stringify(entries))
}

function lintBaseline(root, policyExists, files, entries = {}) {
  initialize(root)
  setSuppressions(root, entries)

  const paths = [suppressions]

  if (policyExists)
    paths.push(
      quality + 'test-interaction-policy.mjs',
      quality + 'no-fixed-test-wait.mts',
    )

  for (const [file, contents] of Object.entries(files)) {
    put(root, file, contents)
    paths.push(file)
  }

  baseline(root, paths)
}

function assertLintFailure(result, expected) {
  expect(result.status).toBe(1)
  expect(result.stdout).toBe('')
  expect(result.stderr).toContain(expected)
}

test('staged lint rejects growing suppression debt, but accepts unchanged nonratcheted debt', () => {
  withFixture(lintSources, (fixture) => {
    const { root } = fixture
    const file = 'src/fixture.mjs'

    lintBaseline(
      root,
      true,
      { [file]: 'export const x = 1\n' },
      { [file]: { 'id-length': { count: 1 } } },
    )
    put(root, file, 'export const x = 2\n')
    git(root, 'add', '--', file)
    assertClean(execute(fixture, lintSources[0]))
    setSuppressions(root, { [file]: { 'id-length': { count: 2 } } })
    git(root, 'add', '--', suppressions)
    assertLintFailure(
      execute(fixture, lintSources[0]),
      `New lint suppression: ${file} (id-length)`,
    )
  })
})

test('staged lint grandfathers original fixed-wait and interaction debt only if the policy is new', () => {
  withFixture(lintSources, (fixture) => {
    const { root } = fixture
    const file = 'tests/fixture.dom.test.mjs'
    const violations =
      'document.querySelector(".example")\npage.waitForTimeout(1)\n'

    lintBaseline(root, false, {
      [file]: violations + 'export const fixtureValue = 1\n',
    })
    setSuppressions(root, {
      [file]: { [interaction]: { count: 1 }, [fixedWait]: { count: 1 } },
    })
    put(root, file, violations + 'export const fixtureValue = 2\n')
    git(root, 'add', '--', suppressions, file)
    assertClean(execute(fixture, lintSources[0]))
    put(
      root,
      file,
      violations.replace('waitForTimeout(1)', 'waitForTimeout(2)') +
        'export const fixtureValue = 2\n',
    )
    git(root, 'add', '--', file)
    assertLintFailure(execute(fixture, lintSources[0]), `(${fixedWait})`)
  })
})

test('staged lint accepts visibility suppressions only for the rule added on its own', () => {
  withFixture(lintSources, (fixture) => {
    const { root } = fixture

    lintBaseline(root, true, {})

    const file = 'src/fixture.mjs'

    put(
      root,
      'tsconfig.quality.json',
      JSON.stringify({
        compilerOptions: {
          strict: true,
          module: 'NodeNext',
          allowImportingTsExtensions: true,
          noEmit: true,
          skipLibCheck: true,
        },
        include: ['tests/quality/**/*.mts'],
      }),
    )
    setSuppressions(root, { [file]: { [visibility]: { count: 1 } } })
    git(root, 'add', '--', suppressions, quality + 'no-hidden-native-ui.mts')
    assertClean(execute(fixture, lintSources[0]))
    put(root, file, 'export const fixtureValue = 1\n')
    git(root, 'add', '--', file)
    assertLintFailure(
      execute(fixture, lintSources[0]),
      `New lint suppression: ${file} (${visibility})`,
    )
  })
})

test('staged lint reports fresh diagnostics including parser errors', () => {
  withFixture(lintSources, (fixture) => {
    const { root } = fixture

    lintBaseline(root, true, {})
    put(root, 'src/short.mjs', 'export const x = 1\n')
    put(root, 'src/invalid.mjs', 'export const = 1\n')
    git(root, 'add', '--', 'src')

    const result = execute(fixture, lintSources[0])

    assertLintFailure(result, 'src/short.mjs:1:14')

    expect(result.stderr).toContain('(id-length)')
    expect(result.stderr).toContain('src/invalid.mjs:1:14 Parsing error:')
  })
})
