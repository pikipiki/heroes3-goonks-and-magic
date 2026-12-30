import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { Linter } from 'eslint'
import * as quality from '../git-quality.mjs'
import timer from '../no-set-timeout.mts'
import fixed from '../no-fixed-test-wait.mjs'
const root = quality.repository
const git = (...args) =>
  execFileSync('git', ['-c', 'core.hooksPath=/dev/null', ...args], {
    cwd: root,
    encoding: 'utf8',
  }).trim()
const put = (path, text) => {
  const file = join(root, path)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, text)
}
const baseText =
  'const first = 1\nsetTimeout(() => {}, 1)\nconst last = 2\nsetTimeout(() => {}, 2)\n'
const path = 'src/example.mjs'
const lint = (text) =>
  new Linter().verify(text, [
    {
      languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
      plugins: {
        goonk: {
          rules: { 'no-set-timeout': timer, 'no-fixed-test-wait': fixed },
        },
      },
      rules: {
        'goonk/no-set-timeout': 'error',
        'goonk/no-fixed-test-wait': 'error',
      },
    },
  ])
let calls = 0
const eslint = {
  async lintText(text) {
    calls++
    return [{ messages: lint(text) }]
  },
}
const timerMessages = (text) =>
  lint(text).filter((message) => message.ruleId === quality.timerRule)

async function assertHistoricalRuleDebt(base) {
  const allowed = [
    'testing-library/no-node-access',
    'playwright/no-wait-for-timeout',
    'goonk/no-browser-test-bypass',
    'goonk/no-dom-test-bypass',
    'goonk/no-unawaited-browser-action',
  ]
  for (const name of allowed) {
    assert.equal(quality.isInteractionRule(name), true)
    assert.equal(quality.isRatchetedRule(name), true)
  }
  assert.equal(quality.isInteractionRule('no-unused-vars'), false)
  assert.equal(quality.isRatchetedRule('no-unused-vars'), false)
  assert.equal(quality.isRatchetedRule(quality.timerRule), true)
  assert.equal(quality.isRatchetedRule(quality.fixedWaitRule), true)
  assert.equal(quality.isInteractionPolicyNew(base), true)
  assert.equal(quality.isFixedWaitRuleNew(base), true)
  assert.equal(
    await quality.initialRuleDebt(
      eslint,
      'src/missing.mjs',
      base,
      quality.timerRule,
    ),
    0,
  )
  assert.equal(
    await quality.initialRuleDebt(eslint, path, base, quality.timerRule),
    2,
  )
  assert.equal(await quality.initialFixedWaitDebt(eslint, path, base), 2)
  assert.equal(
    await quality.initialRuleDebt(
      eslint,
      'src/other.mjs',
      base,
      quality.timerRule,
    ),
    0,
  )
  assert.equal(calls, 2)
}

function assertRuleRegistration(base) {
  assert.deepEqual([...quality.newNativeVisibilityRules(base)], [])
  const legacy = 'tests/quality/no-hidden-native-ui.mjs'
  const migrated = 'tests/quality/no-hidden-native-ui.mts'

  put(legacy, 'export {}\n')
  git('add', legacy)
  git('commit', '--no-gpg-sign', '-qm', 'legacy visibility rule')
  const legacyBase = git('rev-parse', 'HEAD')

  put(migrated, 'export {}\n')
  git('add', migrated)
  assert.deepEqual([...quality.newNativeVisibilityRules(legacyBase, true)], [])
  git('rm', '--', legacy)
  assert.deepEqual([...quality.newNativeVisibilityRules(legacyBase, true)], [])
  assert.deepEqual(
    [...quality.newNativeVisibilityRules(base, true)],
    ['goonk/no-hidden-native-ui'],
  )
  put('tests/quality/no-hidden-native-markup.mjs', 'export {}\n')
  git('add', 'tests/quality/no-hidden-native-markup.mjs')
  assert.deepEqual([...quality.newNativeVisibilityRules(base, true)], [])
  put('tests/quality/test-interaction-policy.mjs', 'export {}\n')

  git('add', 'tests/quality')
  git('commit', '--no-gpg-sign', '-qm', 'generic rules')
  assert.equal(quality.isInteractionPolicyNew('HEAD'), false)
  assert.equal(quality.isFixedWaitRuleNew('HEAD'), false)
  assert.ok(
    quality
      .changedSources([base])
      .includes('tests/quality/test-interaction-policy.mjs'),
  )
}

async function assertTimerChanges(base) {
  assert.deepEqual(
    await quality.newTimerDiagnostics(eslint, path, [], base),
    [],
  )
  assert.deepEqual(
    await quality.newTimerDiagnostics(
      eslint,
      path,
      timerMessages(baseText),
      base,
    ),
    [],
  )
  const inserted = 'const added = 0\n' + baseText
  put(path, inserted)
  assert.deepEqual(
    await quality.newTimerDiagnostics(
      eslint,
      path,
      timerMessages(inserted),
      base,
    ),
    [],
  )
  const changed =
    'const added = 0\n' +
    baseText.replace('const last = 2', 'setTimeout(() => {}, 3)')
  put(path, changed)
  const report = await quality.newTimerDiagnostics(
    eslint,
    path,
    timerMessages(changed),
    base,
  )
  assert.equal(report.length, 1)
  assert.equal(report[0].line, 4)
  git('add', path)
  assert.equal(
    (
      await quality.newTimerDiagnostics(
        eslint,
        path,
        timerMessages(changed),
        base,
        true,
      )
    ).length,
    1,
  )
  git('reset', '--quiet', 'HEAD', '--', path)
  const deleted = baseText.replace('const first = 1\n', '')
  put(path, deleted)
  assert.deepEqual(
    await quality.newTimerDiagnostics(
      eslint,
      path,
      timerMessages(deleted),
      base,
    ),
    [],
  )
  const modified = baseText.replace('const last = 2', 'const last = 3')
  put(path, modified)
  assert.deepEqual(
    await quality.newTimerDiagnostics(
      eslint,
      path,
      timerMessages(modified),
      base,
    ),
    [],
  )
  return modified
}

async function assertDiagnosticCoordinates(base, modified) {
  const [first] = timerMessages(modified)
  assert.equal(
    (
      await quality.newTimerDiagnostics(
        eslint,
        path,
        [{ ...first, column: first.column + 1 }],
        base,
      )
    ).length,
    1,
  )
  assert.equal(
    (
      await quality.newTimerDiagnostics(
        eslint,
        path,
        [{ ...first, endColumn: first.endColumn + 1 }],
        base,
      )
    ).length,
    1,
  )
  const { endLine, ...partial } = first
  assert.deepEqual(
    await quality.newTimerDiagnostics(eslint, path, [partial], base),
    [],
  )
  assert.equal(endLine, first.line)
}

test('real disposable git repository: policy discovery, historical debt and changed diagnostics', async () => {
  git('init', '-q')
  git('config', 'user.name', 'Fixture')
  git('config', 'user.email', 'fixture@example.invalid')
  git('config', 'commit.gpgsign', 'false')
  put(path, baseText)
  put('src/other.mjs', 'export const item = 1\n')
  git('add', 'src')
  git('commit', '--no-gpg-sign', '-qm', 'base')
  const base = git('rev-parse', 'HEAD')
  await assertHistoricalRuleDebt(base)
  assertRuleRegistration(base)
  const modified = await assertTimerChanges(base)
  await assertDiagnosticCoordinates(base, modified)
})
