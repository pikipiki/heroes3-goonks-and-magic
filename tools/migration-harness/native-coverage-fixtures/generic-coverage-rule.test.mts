import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Linter } from 'eslint'
import type { Rule } from 'eslint'

const allowed: Record<string, { file: string; name: string; good: string }> = {
  'rule-timeout': {
    file: 'no-set-timeout.mts',
    name: 'setTimeout',
    good: 'queueMicrotask(() => {})',
  },
  'rule-effect': {
    file: 'no-use-effect.mts',
    name: 'useEffect',
    good: 'useMemo(() => 1, [])',
  },
}
if (process.env.QUALITY_LOT === undefined) {
  throw new Error('Missing rule partition')
}

const target = allowed[process.env.QUALITY_LOT]
assert.ok(target)
const rule: Rule.RuleModule = (await import(`./tests/quality/${target.file}`))
  .default
const lint = (source: string): Linter.LintMessage[] =>
  new Linter().verify(source, [
    {
      languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
      plugins: { probe: { rules: { restricted: rule } } },
      rules: { 'probe/restricted': 'error' },
    },
  ])
test('rule flags direct and computed uses and permits unrelated actions', () => {
  for (const source of [
    `${target.name}(() => {})`,
    `globalThis['${target.name}'](() => {})`,
  ]) {
    const messages = lint(source)
    assert.equal(messages.length, 1)
    if (messages[0] === undefined) {
      throw new Error('Missing rule finding')
    }

    assert.equal(messages[0].ruleId, 'probe/restricted')
    assert.equal(messages[0].messageId, 'restricted')
  }
  assert.deepEqual(lint(target.good), [])
  assert.deepEqual(lint(`const label = '${target.name}'`), [])
})
