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
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, expect, it } from 'vitest'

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

function qualityCheck(script) {
  return spawnSync(process.execPath, [`tests/quality/${script}.mjs`], {
    cwd: fixtureRoot,
    encoding: 'utf8',
  })
}

beforeEach(() => {
  fixtureRoot = mkdtempSync(join(tmpdir(), 'goonk-precommit-'))
  command('init', '-q')
  const quality = 'tests/quality'
  write(quality + '/eslint-suppressions.json', '{}\n')
  write('web/legacy.mjs', 'export const roster={alpha:1}\n')
  write('web/formatted.mjs', 'export const roster = { alpha: 1 }\n')
  write(
    quality + '/eslint.config.mjs',
    'export default [{files:["**/*.mjs"],rules:{"id-length":["error",{min:3}]}}]\n',
  )
  for (const file of [
    'prettier.config.mjs',
    quality + '/git-quality.mjs',
    quality + '/check-format.mjs',
    quality + '/check-staged-lint.mjs',
  ]) {
    copyFileSync(join(checkout, file), join(fixtureRoot, file))
  }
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
  const failure = qualityCheck('check-staged-lint')
  expect(failure.status).toBe(1)
  expect(failure.stderr).toContain('(id-length)')
  command('add', 'web/staged.mjs')
  write('web/staged.mjs', 'const xx = 1\n')
  expect(qualityCheck('check-staged-lint').status).toBe(0)
})

it('blocks newly introduced suppressions', () => {
  write(
    'tests/quality/eslint-suppressions.json',
    '{"web/staged.mjs":{"id-length":{"count":1}}}\n',
  )
  command('add', 'tests/quality/eslint-suppressions.json')
  const failure = qualityCheck('check-staged-lint')
  expect(failure.status).toBe(1)
  expect(failure.stderr).toContain('New lint suppression')
})

it('allows initial native visibility suppressions only with unchanged application sources', () => {
  const rule = 'tests/quality/no-hidden-native-ui.mjs'
  const baseline = 'tests/quality/eslint-suppressions.json'
  write(rule, 'export default {}\n')
  write(
    baseline,
    '{"web/legacy.mjs":{"goonk/no-hidden-native-ui":{"count":1}}}\n',
  )
  command('add', rule, baseline)
  expect(qualityCheck('check-staged-lint').status).toBe(0)

  write('web/staged.mjs', 'panel.hidden = true\n')
  command('add', 'web/staged.mjs')
  const failure = qualityCheck('check-staged-lint')
  expect(failure.status).toBe(1)
  expect(failure.stderr).toContain('New lint suppression')
})

it('requires formatting for new and already clean files while allowing edits to older formatting', () => {
  write('web/legacy.mjs', 'export const roster={alpha:2}\n')
  command('add', 'web/legacy.mjs')
  expect(qualityCheck('check-format').status).toBe(0)
  write('web/formatted.mjs', 'export const roster={alpha:2}\n')
  write('web/new-layout.css', '.roster{color:red}\n')
  command('add', 'web/formatted.mjs', 'web/new-layout.css')
  write('web/new-layout.css', '.roster {\n  color: red;\n}\n')
  const failure = qualityCheck('check-format')
  expect(failure.status).toBe(1)
  expect(failure.stderr).toContain('Prettier: web/formatted.mjs')
  expect(failure.stderr).toContain('Prettier: web/new-layout.css')
  expect(failure.stderr).not.toContain('Prettier: web/legacy.mjs')
})
