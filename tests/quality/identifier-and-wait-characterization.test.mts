import { Linter } from 'eslint'
import { expect, it } from 'vitest'
import noFixedTestWait from './no-fixed-test-wait.mjs'
import { restrictIdentifier } from './restrict-identifier.mts'
import type { Rule } from 'eslint'

const restriction = restrictIdentifier(
  'blockedAction',
  'Use the supported action.',
)

const problems: (
  source: string,
  rule: Rule.RuleModule,
) => Array<{ ruleId: string | null; messageId: string | undefined }> = (
  source,
  rule,
) => {
  const linter = new Linter()

  return linter
    .verify(source, [
      {
        languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
        plugins: { probe: { rules: { restriction: rule } } },
        rules: { 'probe/restriction': 'error' },
      },
    ])
    .map(({ ruleId, messageId }) => ({ ruleId, messageId }))
}

const violation = { ruleId: 'probe/restriction', messageId: 'restricted' }

it.each<
  | 'export { "blockedAction" as publicAction } from "library";'
  | 'export { publicAction as "blockedAction" } from "library";'
  | 'const { blockedAction } = target;'
  | 'target[blockedAction]();'
  | 'class Service { ["blockedAction"]() {} }'
  | 'class Service { "blockedAction" = true; }'
>([
  'export { "blockedAction" as publicAction } from "library";',
  'export { publicAction as "blockedAction" } from "library";',
  'const { blockedAction } = target;',
  'target[blockedAction]();',
  'class Service { ["blockedAction"]() {} }',
  'class Service { "blockedAction" = true; }',
])('reports exactly one restriction for %s', (source) => {
  expect(problems(source, restriction)).toEqual([violation])
})

it('distinguishes property access and unrestricted export names from display text', () => {
  expect(
    problems(
      'export { "publicAction" as "displayAction" } from "library"; const label = "blockedAction"; target["permittedAction"]();',
      restriction,
    ),
  ).toEqual([])
})

it.each<
  | 'await helper.wait(100);'
  | 'await helper.sleep(0);'
  | 'await helper.delay(10 + 5);'
  | 'const methodName = "sleep"; await helper[methodName](100);'
>([
  'await helper.wait(100);',
  'await helper.sleep(0);',
  'await helper.delay(10 + 5);',
  'const methodName = "sleep"; await helper[methodName](100);',
])('reports a numeric wait on a member call: %s', (source) => {
  expect(problems(source, noFixedTestWait)).toEqual([violation])
})

it.each<
  | 'await signal.wait();'
  | 'await wait("ready");'
  | 'await helper.wait({ event: "ready", timeout: 1000 });'
  | 'await helper.wait(() => ready);'
  | 'await makeListener()();'
  | 'await signal.waitForTask({ timeout: 1000 });'
  | 'await helper[methodName](() => ready);'
>([
  'await signal.wait();',
  'await wait("ready");',
  'await helper.wait({ event: "ready", timeout: 1000 });',
  'await helper.wait(() => ready);',
  'await makeListener()();',
  'await signal.waitForTask({ timeout: 1000 });',
  'await helper[methodName](() => ready);',
])('allows event and completion-based calls: %s', (source) => {
  expect(problems(source, noFixedTestWait)).toEqual([])
})
