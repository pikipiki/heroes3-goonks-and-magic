import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  copyFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'

import type { SpawnSyncReturns } from 'node:child_process'

const [workspace, sandbox, raw] = process.argv.slice(2)
if (workspace === undefined || sandbox === undefined) {
  throw new Error('Missing local CI paths')
}

if (raw === undefined) {
  throw new Error('Missing coverage output')
}

const root = join(sandbox, 'repo')
const temporary = join(sandbox, 'tmp')
const bin = join(sandbox, 'bin')
const argsFile = join(sandbox, 'token-calls')
for (const path of [
  temporary,
  bin,
  join(root, '.github/workflows'),
  join(root, 'tests/quality'),
]) {
  mkdirSync(path, { recursive: true })
}
const source = join(root, 'tests/quality/ci-local.mjs')
copyFileSync(join(workspace, 'tests/quality/ci-local.mjs'), source)
copyFileSync(
  join(workspace, 'tests/quality/local-check-workspace.mts'),
  join(root, 'tests/quality/local-check-workspace.mts'),
)
writeFileSync(
  join(bin, 'lsof'),
  '#!/bin/sh\ncase "$2" in -iTCP:8765) exit 0;; *) exit 1;; esac\n',
  { mode: 0o755 },
)
writeFileSync(
  join(bin, 'gh'),
  '#!/bin/sh\n[ "$*" = "auth token" ] || exit 9\nprintf "called\\n" >> "$TEST_TOKEN_CALLS"\nprintf "fixture-token\\n"\n',
  { mode: 0o755 },
)
function git(...args: string[]): string {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' })
  assert.ifError(result.error)
  assert.equal(result.status, 0, result.stderr)
  return result.stdout.trim()
}

git('init', '-q')
git('config', 'user.email', 'fixture@example.invalid')
git('config', 'user.name', 'CI Fixture')
git('remote', 'add', 'origin', 'https://github.com/example/fixture.git')
git('add', 'tests/quality/ci-local.mjs')
git('commit', '-qm', 'Fixture baseline')
git('update-ref', 'refs/remotes/origin/main', 'HEAD')
const baseline = git('rev-parse', 'origin/main')
git(
  'commit',
  '--allow-empty',
  '-qm',
  'Fixture edit',
  '-m',
  'Visual-change: hero, troops',
)

const expression: (body: string) => string = (body) =>
  '$' + '{{ ' + body + ' }}'
const config = [
  { name: 'Checkout', uses: 'actions/checkout@v4' },
  { name: 'No command' },
  { name: 'Dependencies', run: 'npm ci' },
  {
    name: 'Locked dependencies',
    run: 'pnpm install --frozen-lockfile --ignore-scripts',
  },
  { if: "matrix.suite == 'alpha'", run: 'echo unnamed' },
  { name: 'Install local browser', run: 'exit 9' },
  {
    name: 'Build the last deployed version as visual reference',
    if: expression("!cancelled() && matrix.suite == 'alpha'"),
    run: 'printf \'%s\\n\' "GOONK_VISUAL_REFERENCE_SHA=$GITHUB_SHA" skip-line >> "$GITHUB_ENV"',
  },
  {
    name: 'Verify environment contract',
    if: "matrix.suite == 'alpha'",
    env: {
      PORT: 8765,
      SERVER: 'http://localhost:8765',
      ENV_VALUE: expression('env.GOONK_VISUAL_CHANGES'),
      UNKNOWN_ENV: expression('env.FIXTURE_UNDEFINED'),
      VAR_VALUE: expression('vars.FIXTURE_CONFIG'),
      UNKNOWN_VAR: expression('vars.FIXTURE_UNDEFINED'),
      BEFORE: expression('github.event.before'),
      TOKEN_VALUE: expression('github.token'),
      TOKEN_REPEAT: expression('github.token'),
      SUITE: expression('matrix.suite'),
      TEMP_COPY: expression('runner.temp'),
    },
    run: [
      '[[ $GITHUB_REPOSITORY == example/fixture && $BEFORE == "$GITHUB_SHA" ]]',
      '[[ $PORT == 8766 && $SERVER == http://localhost:8766 ]]',
      '[[ $TOKEN_VALUE == fixture-token && $TOKEN_REPEAT == fixture-token ]]',
      '[[ $SUITE == alpha && $TEMP_COPY == "$RUNNER_TEMP" ]]',
      '[[ $ENV_VALUE == "hero troops extra" && -z $UNKNOWN_ENV ]]',
      '[[ $VAR_VALUE == enabled && -z $UNKNOWN_VAR ]]',
      'echo contract-ok',
    ].join('\n'),
  },
  { name: 'First beta failure', if: "matrix.suite == 'beta'", run: 'exit 3' },
  {
    name: 'Second beta check',
    if: "matrix.suite == 'beta'",
    run: 'echo reached-beta',
  },
]
const writeWorkflow: (steps: readonly unknown[]) => void = (steps) =>
  writeFileSync(
    join(root, '.github/workflows/pages.yml'),
    JSON.stringify({
      jobs: {
        build: { strategy: { matrix: { suite: ['alpha', 'beta'] } }, steps },
      },
    }),
  )

function run(
  args: string[],
  status: number,
  extraChanges: string | null = 'extra hero',
): SpawnSyncReturns<string> {
  const environment = { ...process.env }
  delete environment.GOONK_VISUAL_CHANGES
  if (extraChanges !== null) environment.GOONK_VISUAL_CHANGES = extraChanges
  const result = spawnSync(process.execPath, [source, ...args], {
    cwd: root,
    encoding: 'utf8',
    env: {
      ...environment,
      NODE_V8_COVERAGE: raw,
      TMPDIR: temporary,
      PATH: bin + ':' + process.env.PATH,
      TEST_TOKEN_CALLS: argsFile,
      FIXTURE_CONFIG: 'enabled',
      GOONK_CHECK_MIN_FREE_GIB: '1',
    },
  })
  assert.ifError(result.error)
  assert.equal(result.status, status, result.stderr + result.stdout)
  return result
}

writeWorkflow(config)
const listed = run(['--list'], 0).stdout.trim()
assert.equal(
  listed,
  'alpha\n  undefined\n  Build the last deployed version as visual reference\n  Verify environment contract\n\nbeta\n  First beta failure\n  Second beta check',
)
assert.match(
  run(['--list', '--suite', 'unknown'], 1).stderr,
  /Unknown suite unknown/,
)
assert.match(run(['--bad'], 1).stderr, /Unknown argument --bad/)
const successful = run(['--suite', 'alpha', '--step', 'Verify'], 0).stdout
assert.match(successful, /Local declared visual changes: hero troops extra/)
assert.match(successful, /contract-ok/)
assert.doesNotMatch(successful, /unnamed/)
assert.match(successful, /=== Summary ===\nPASS alpha/)
assert.equal(readFileSync(argsFile, 'utf8'), 'called\n')
assert.doesNotMatch(run(['--suite', 'beta'], 1).stdout, /reached-beta/)
const continued = run(['--suite', 'beta', '--keep-going'], 1).stdout
assert.match(continued, /reached-beta/)
assert.match(continued, /FAIL beta: First beta failure/)
const history = readFileSync(
  join(temporary, 'goonk-ci-local/history.log'),
  'utf8',
)
  .trim()
  .split('\n')
assert.deepEqual(readdirSync(join(temporary, 'goonk-ci-local')), [
  'history.log',
])
assert.equal(history.length, 3)
if (history[0] === undefined || history[2] === undefined) {
  throw new Error('Incomplete local CI history')
}

assert.match(history[0], /\{"alpha":\[\]\}$/)
assert.match(history[2], /\{"beta":\["First beta failure"\]\}$/)
assert.match(baseline, /^[a-f0-9]{40}$/)
writeWorkflow([
  { name: 'Unsupported condition', if: 'unexpected()', run: 'exit 9' },
])
assert.match(run(['--list'], 1).stderr, /Unsupported condition: unexpected/)
writeWorkflow([
  {
    name: 'Unsupported expression',
    run: 'echo ' + expression('unknown.value'),
  },
])
assert.match(
  run(['--suite', 'alpha'], 1).stderr,
  /Unsupported expression:\s+unknown\.value/,
)
writeWorkflow([
  config.find(
    ({ name }) =>
      name === 'Build the last deployed version as visual reference',
  ),
  {
    name: 'Check inherited visual changes',
    env: { FIXTURE_CHECK: 'enabled' },
    'timeout-minutes': 1,
    run: '[[ $GOONK_VISUAL_CHANGES == "hero troops" && $FIXTURE_CHECK == enabled ]]',
  },
])
assert.match(
  run(['--suite', 'alpha'], 0, null).stdout,
  /Local declared visual changes: hero troops\n/,
)
const referenceStep = config.find(
  ({ name }) => name === 'Build the last deployed version as visual reference',
)
writeWorkflow([
  {
    ...referenceStep,
    run: 'printf "GOONK_VISUAL_REFERENCE_SHA=%s\\n" "$(git rev-parse HEAD)" >> "$GITHUB_ENV"',
  },
])
assert.match(
  run(['--suite', 'alpha'], 0, null).stdout,
  /Local declared visual changes: none\n/,
)
const retained = run(['--suite', 'alpha', '--keep-scratch'], 0).stdout
assert.match(retained, /Dossier temporaire conservé/)
assert.equal(
  readdirSync(join(temporary, 'goonk-ci-local')).filter((entry) =>
    entry.startsWith('alpha-'),
  ).length,
  1,
)
console.log(
  'Local CLI invocations and scratch retention verified in a disposable checkout.',
)
