import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [workspace, rawDir] = process.argv.slice(2)
const fixture = join(rawDir, 'checkout')
const quality = 'tests/quality'
const baseline = quality + '/eslint-suppressions.json'
const timer = quality + '/no-set-timeout.mts'
const waits = quality + '/no-fixed-test-wait.mjs'
const interactions = quality + '/test-interaction-policy.mjs'
const visibility = quality + '/no-hidden-native-ui.mjs'
const source = 'web/probe.mjs'
const test = 'tests/probe.dom.test.mjs'
const timerRule = 'goonk/no-set-timeout'
const waitRule = 'goonk/no-fixed-test-wait'
const interactionRule = 'goonk/no-dom-test-bypass'
const visibilityRule = 'goonk/no-hidden-native-ui'
const originalTimer =
  'export function readTimer(task) { setTimeout(task, 5) }\n'
const originalTest = "page.waitForTimeout(5)\ndocument.querySelector('div')\n"
const originalDebt = {
  [source]: { [timerRule]: { count: 1 } },
  [test]: { [waitRule]: { count: 1 }, [interactionRule]: { count: 1 } },
}

function write(path, data) {
  writeFileSync(join(fixture, path), data)
}

function writeDebt(data) {
  write(baseline, JSON.stringify(data))
}

function git(...args) {
  const result = spawnSync('git', args, { cwd: fixture, encoding: 'utf8' })
  assert.ifError(result.error)
  assert.equal(result.status, 0, result.stderr)
  return result.stdout.trim()
}

function commit(message, paths) {
  git('add', '--', ...paths)
  git('commit', '-qm', message)
  return git('rev-parse', 'HEAD')
}

function run({ base, status, match, extra = [], loader }) {
  const environment = { ...process.env, NODE_V8_COVERAGE: rawDir }
  if (base === undefined) delete environment.QUALITY_BASE
  else environment.QUALITY_BASE = base
  const startup = loader ? ['--import', join(fixture, loader)] : []
  const result = spawnSync(
    process.execPath,
    [...startup, quality + '/lint.mjs', ...extra],
    {
      cwd: fixture,
      env: environment,
      encoding: 'utf8',
      timeout: 45_000,
    },
  )
  assert.ifError(result.error)
  const output = result.stdout + result.stderr
  assert.equal(result.status, status, output)
  if (match) assert.match(output, match)
}

function setup() {
  mkdirSync(join(fixture, quality), { recursive: true })
  mkdirSync(join(fixture, 'web'))
  for (const file of [
    'lint.mjs',
    'git-quality.mjs',
    'migration-renames.mts',
    'check-erased-module.mts',
    'executable-module-tree.mts',
    'rewrite-migration-imports.mts',
    'eslint.config.mjs',
    'jsx-a11y-props.mts',
    'require-image-alt.mts',
    'no-click-only-static-control.mts',
    'icon-button-name.mts',
    'test-interaction-policy.mjs',
    'no-hidden-native-ui.mjs',
    'no-hidden-native-markup.mjs',
    'no-hidden-native-template.mjs',
    'no-hidden-react-ui.mjs',
    'dom-visibility.mjs',
    'no-use-effect.mts',
    'no-fixed-test-wait.mjs',
    'no-set-timeout.mts',
    'restrict-identifier.mjs',
    'restrict-identifier.d.mts',
  ]) {
    copyFileSync(join(workspace, quality, file), join(fixture, quality, file))
  }
  symlinkSync(
    join(workspace, 'node_modules'),
    join(fixture, 'node_modules'),
    'dir',
  )
  symlinkSync(
    join(workspace, quality, 'node_modules'),
    join(fixture, quality, 'node_modules'),
  )
  write(
    'tsconfig.quality.json',
    JSON.stringify({
      compilerOptions: { strict: true, module: 'NodeNext', noEmit: true },
      include: ['tests/quality/**/*.mts'],
    }),
  )
  git('init', '-q')
  git('config', 'user.email', 'quality@example.invalid')
  git('config', 'user.name', 'Quality Contract')
  write(source, 'export const ready = true\n')
  write('web/keep.txt', 'non-lintable input\n')
  const noBaseline = commit('no baseline', [source, 'web/keep.txt'])
  writeDebt({})
  run({ status: 0 })
  run({ base: '0'.repeat(40), status: 0 })
  run({ base: noBaseline, status: 0 })
  run({
    base: 'not-a-commit',
    status: 1,
    match: /QUALITY_BASE requires a full commit hash/,
  })
}

function validateHistory() {
  write(source, originalTimer)
  write(test, originalTest)
  writeDebt({})
  const oldSnapshot = commit('legacy before policies', [source, test, baseline])
  writeDebt(originalDebt)
  run({ base: oldSnapshot, status: 0 })
  write(source, 'export function readTimer(task) { setTimeout(task, 8) }\n')
  run({ base: oldSnapshot, status: 0 })
  write(source, originalTimer)

  const newVisibilityBase = commit('other policies in place', [
    timer,
    waits,
    interactions,
    baseline,
  ])
  git('add', '--', visibility)
  const extraDebt = structuredClone(originalDebt)
  extraDebt[source][visibilityRule] = { count: 1 }
  writeDebt(extraDebt)
  run({ base: newVisibilityBase, status: 2, match: /unpruned-suppressions/ })
  writeDebt(originalDebt)

  const currentSnapshot = commit('visibility policy tracked', [visibility])
  const debtIncrease = structuredClone(originalDebt)
  debtIncrease[source][timerRule].count = 2
  run({ base: currentSnapshot, status: 0 })
  writeDebt(debtIncrease)
  run({ base: currentSnapshot, status: 1, match: /New lint suppression/ })
  const novelDebt = structuredClone(originalDebt)
  novelDebt[source]['id-length'] = { count: 1 }
  writeDebt(novelDebt)
  run({
    base: currentSnapshot,
    status: 1,
    match: /New lint suppression.*id-length/,
  })

  writeDebt(originalDebt)
  write(source, 'export function readTimer(task) { setTimeout(task, 8) }\n')
  run({
    base: currentSnapshot,
    status: 1,
    match: /web\/probe.mjs:1:.*goonk\/no-set-timeout/,
  })
  write(source, originalTimer)

  write(test, originalTest + 'const x = 1\n')
  run({ base: currentSnapshot, status: 1, match: /id-length/ })
  write(test, 'const =\n')
  run({ base: currentSnapshot, status: 2, match: /Parsing error/ })
  write(test, originalTest)
}

setup()
validateHistory()
write(
  'kill-eslint.mjs',
  "process.kill(process.pid, 'SIGTERM')\nexport default []\n",
)
run({ extra: ['--config', 'kill-eslint.mjs'], status: 1 })
write(
  'invalid-exec.mjs',
  "Object.defineProperty(process,'execPath',{value:'/missing-goonk-node-contract'})\n",
)
run({ loader: 'invalid-exec.mjs', status: 1, match: /ENOENT/ })
console.log('Lint CLI verified against real Git history and ESLint policies.')
