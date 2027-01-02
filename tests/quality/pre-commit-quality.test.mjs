import { execFileSync, spawnSync } from 'node:child_process'
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { afterEach, beforeEach, expect, it } from 'vitest'
import {
  copyEngineOrders,
  copyRequiredValueForFixture,
} from './git-rename-test-fixtures.mts'

const checkout = fileURLToPath(new URL('../..', import.meta.url))
let fixtureRoot

function command(...args) {
  return execFileSync('git', args, { cwd: fixtureRoot, stdio: 'pipe' })
}

function write(filename, source) {
  const file = join(fixtureRoot, filename)

  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, source)
}

function qualityCheck(script, environment = process.env) {
  return spawnSync(process.execPath, [`tests/quality/${script}`], {
    cwd: fixtureRoot,
    encoding: 'utf8',
    env: environment,
  })
}

beforeEach(() => {
  fixtureRoot = mkdtempSync(join(tmpdir(), 'goonk-precommit-'))
  command('init', '-q')

  copyRequiredValueForFixture(checkout, fixtureRoot)
  copyEngineOrders(checkout, fixtureRoot)

  const quality = 'tests/quality'

  write(quality + '/eslint-suppressions.json', '{}\n')
  write(quality + '/browser-signal-baseline.json', '{}\n')
  write('web/legacy.mjs', 'export const roster={alpha:1}\n')
  write('web/formatted.mjs', 'export const roster = { alpha: 1 }\n')
  write(
    quality + '/eslint.config.mjs',
    'export default [{files:["**/*.{mjs,mts}"],rules:{"id-length":["error",{min:3}]}}]\n',
  )

  for (const file of [
    'prettier.config.mts',
    quality + '/git-quality.mjs',
    quality + '/check-format.mts',
    quality + '/check-staged-lint.mjs',
    quality + '/migration-renames.mts',
    quality + '/migration-storage-captures.mts',
    quality + '/migration-replay-scope.mts',
    quality + '/migration-narrowing-guards.mts',
    quality + '/migration-native-probe.mts',
    quality + '/migration-http-response.mts',
    quality + '/migration-guard-layouts.mts',
    quality + '/migration-game-fixtures.mts',
    quality + '/migration-wog-fixtures.mts',
    quality + '/migration-worker-fixtures.mts',
    quality + '/migration-named-orders.mts',
    quality + '/migration-scenarios.mts',
    quality + '/migration-guard-aliases.mts',
    quality + '/migration-guard-imports.mts',
    quality + '/migration-file-reader.mts',
    quality + '/migration-json-reader.mts',
    quality + '/migration-guard-fixed-key.mts',
    quality + '/migration-required-guard.mts',
    quality + '/migration-browser-guards.mts',
    quality + '/migration-phone-bounds.mts',
    quality + '/migration-shell-entries.mts',
    quality + '/migration-guard-blocks.mts',
    quality + '/migration-guard-return.mts',
    quality + '/migration-reload-guard.mts',
    quality + '/check-erased-module.mts',
    quality + '/executable-module-tree.mts',
    quality + '/rewrite-migration-imports.mts',
    quality + '/lint.mjs',
    quality + '/restrict-identifier.mts',
  ]) {
    copyFileSync(join(checkout, file), join(fixtureRoot, file))
  }

  symlinkSync(
    join(checkout, 'node_modules'),
    join(fixtureRoot, 'node_modules'),
    'dir',
  )
  symlinkSync(
    join(checkout, quality, 'node_modules'),
    join(fixtureRoot, quality, 'node_modules'),
    'dir',
  )
  command('add', 'web', quality + '/eslint-suppressions.json')
  command(
    '-c',
    'user.name=Quality Test',
    '-c',
    'user.email=quality@localhost',
    'commit',
    '-qm',
    'Fixture',
  )
})

afterEach(() => {
  rmSync(fixtureRoot, { recursive: true, force: true })
})

it('rejects ESLint errors in the index even after the working copy is fixed', () => {
  write('web/staged.mjs', 'const xx = 1\n')
  command('add', 'web/staged.mjs')
  write('web/staged.mjs', 'const roster = 1\n')

  const failure = qualityCheck('check-staged-lint.mjs')

  expect(failure.status).toBe(1)
  expect(failure.stderr).toContain('(id-length)')

  command('add', 'web/staged.mjs')
  write('web/staged.mjs', 'const xx = 1\n')

  expect(qualityCheck('check-staged-lint.mjs').status).toBe(0)
})

it('blocks newly introduced suppressions', () => {
  write(
    'tests/quality/eslint-suppressions.json',
    '{"web/staged.mjs":{"id-length":{"count":1}}}\n',
  )
  command('add', 'tests/quality/eslint-suppressions.json')

  const failure = qualityCheck('check-staged-lint.mjs')

  expect(failure.status).toBe(1)
  expect(failure.stderr).toContain('New lint suppression')
})

it('rejects new timers in staged React components and Node scripts', () => {
  const config = pathToFileURL(
    join(checkout, 'tests/quality/eslint.config.mjs'),
  )

  write(
    'tests/quality/eslint.config.mjs',
    `export { default } from ${JSON.stringify(config.href)}\n`,
  )

  const component = 'src/TimerProbe.tsx'
  const script = 'scripts/timer-probe.mts'

  write(component, 'globalThis["set" + "Timeout"](reportReady, 50)\n')
  write(script, 'import { setTimeout as delay } from "node:timers/promises"\n')
  command('add', component, script)

  const failure = qualityCheck('check-staged-lint.mjs')

  expect(failure.status).toBe(1)
  expect(failure.stderr).toContain(component)
  expect(failure.stderr).toContain(script)
  expect(failure.stderr.match(/\(goonk\/no-set-timeout\)/g)).toHaveLength(2)

  write(component, 'document.addEventListener("game-ready", reportReady)\n')
  write(script, 'export const deadline = AbortSignal.timeout(50)\n')
  command('add', component, script)

  expect(qualityCheck('check-staged-lint.mjs').status).toBe(0)
})

const legacyFile = 'web/legacy.mjs'

function inheritTimer() {
  const config = pathToFileURL(
    join(checkout, 'tests/quality/eslint.config.mjs'),
  )
  const baseline = 'tests/quality/eslint-suppressions.json'

  write(
    'tests/quality/eslint.config.mjs',
    `export { default } from ${JSON.stringify(config.href)}\n`,
  )
  write('tests/quality/no-set-timeout.mjs', 'export default {}\n')
  write(baseline, '{"web/legacy.mjs":{"goonk/no-set-timeout":{"count":1}}}\n')
  write(
    legacyFile,
    'const schedulerName = "queueMicrotask"\nglobalThis[schedulerName](ready)\n\nsetTimeout(reportReady, 50)\n\nready()\n',
  )
  command('add', legacyFile, baseline, 'tests/quality/no-set-timeout.mjs')
  command(
    '-c',
    'user.name=Quality Test',
    '-c',
    'user.email=quality@localhost',
    'commit',
    '-qm',
    'Inherit a timer',
  )

  const revision = command('rev-parse', 'HEAD').toString().trim()

  return { ...process.env, QUALITY_BASE: revision }
}

it('permits an unchanged legacy timer', () => {
  const environment = inheritTimer()

  write(
    legacyFile,
    'const schedulerName = "queueMicrotask"\nglobalThis[schedulerName](ready)\nsetTimeout(reportReady, 50)\n\nready()\n',
  )
  command('add', legacyFile)

  expect(qualityCheck('check-staged-lint.mjs').status).toBe(0)
  expect(qualityCheck('lint.mjs', environment).status).toBe(0)
})

it('rejects a replaced legacy timer at equal counts', () => {
  const environment = inheritTimer()

  write(
    legacyFile,
    'const schedulerName = "queueMicrotask"\nglobalThis[schedulerName](ready)\n\nready()\nwindow["set" + "Timeout"](reload, 10)\n',
  )
  command('add', legacyFile)

  for (const result of [
    qualityCheck('check-staged-lint.mjs'),
    qualityCheck('lint.mjs', environment),
  ]) {
    expect(result.status).toBe(1)
    expect(result.stderr).toContain(`${legacyFile}:5:`)
    expect(result.stderr).toContain('(goonk/no-set-timeout)')
  }
})

it('rejects a legacy timer hidden behind a computed name', () => {
  const environment = inheritTimer()

  write(
    legacyFile,
    'const schedulerName = "set" + "Timeout"\nglobalThis[schedulerName](ready)\n\nready()\n',
  )
  command('add', legacyFile)

  for (const result of [
    qualityCheck('check-staged-lint.mjs'),
    qualityCheck('lint.mjs', environment),
  ]) {
    expect(result.status).toBe(1)
    expect(result.stderr).toContain(`${legacyFile}:2:`)
    expect(result.stderr).toContain('(goonk/no-set-timeout)')
  }
})

it('allows initial native visibility suppressions only with unchanged application sources', () => {
  const rule = 'tests/quality/no-hidden-native-ui.mts'
  const baseline = 'tests/quality/eslint-suppressions.json'

  write(rule, 'export default {}\n')
  write(
    baseline,
    '{"web/legacy.mjs":{"goonk/no-hidden-native-ui":{"count":1}}}\n',
  )
  command('add', rule, baseline)

  expect(qualityCheck('check-staged-lint.mjs').status).toBe(0)

  write('web/staged.mjs', 'panel.hidden = true\n')
  command('add', 'web/staged.mjs')

  const failure = qualityCheck('check-staged-lint.mjs')

  expect(failure.status).toBe(1)
  expect(failure.stderr).toContain('New lint suppression')
})

it('requires formatting for new and already clean files while allowing edits to older formatting', () => {
  write('web/legacy.mjs', 'export const roster={alpha:2}\n')
  command('add', 'web/legacy.mjs')

  expect(qualityCheck('check-format.mts').status).toBe(0)

  write('web/formatted.mjs', 'export const roster={alpha:2}\n')
  write('web/new-layout.css', '.roster{color:red}\n')
  command('add', 'web/formatted.mjs', 'web/new-layout.css')
  write('web/new-layout.css', '.roster {\n  color: red;\n}\n')

  const failure = qualityCheck('check-format.mts')

  expect(failure.status).toBe(1)
  expect(failure.stderr).toContain('Prettier: web/formatted.mjs')
  expect(failure.stderr).toContain('Prettier: web/new-layout.css')
  expect(failure.stderr).not.toContain('Prettier: web/legacy.mjs')
})
