import { Linter } from 'eslint'
import { expect, it } from 'vitest'
import noHiddenNativeMarkup from './no-hidden-native-markup.mjs'
import noHiddenNativeTemplate from './no-hidden-native-template.mjs'
import {
  interactionPolicy,
  testInteractionRules,
} from './test-interaction-policy.mjs'

import type { Rule } from 'eslint'
import type { TestRuleEntries } from './test-interaction-policy.mjs'

declare const Object: Omit<ObjectConstructor, 'assign'> & {
  assign(
    target: TestRuleEntries,
    ...sources: TestRuleEntries[]
  ): TestRuleEntries
}

const problems: (
  source: string,
  rules: Record<string, Rule.RuleModule>,
) => { ruleId: string | null; messageId: string | undefined }[] = (
  source,
  rules,
) => {
  const linter = new Linter()

  return linter
    .verify(source, [
      {
        languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
        plugins: { probe: { rules } },
        rules: Object.fromEntries(
          Object.keys(rules).map<[string, Linter.RuleEntry]>((name) => [
            `probe/${name}`,
            'error',
          ]),
        ),
      },
    ])
    .map(({ ruleId, messageId }) => ({ ruleId, messageId }))
}

const actions = {
  action: testInteractionRules['no-unawaited-browser-action'],
}
const markup = {
  literal: noHiddenNativeMarkup,
  template: noHiddenNativeTemplate,
}
const missedAction = { ruleId: 'probe/action', messageId: 'unawaited' }
const hiddenTemplate = { ruleId: 'probe/template', messageId: 'hide' }

it.each([
  'locator.click();',
  'locator["fi" + "ll"]("value");',
  'locator?.press("Enter");',
])('requires completion of browser actions: %s', (source) => {
  expect(problems(source, actions)).toEqual([missedAction])
})

it.each([
  'await locator.click();',
  'function completeAction() { return locator.click(); }',
  'console.log("ready");',
  'notifyCompletion();',
  'ready;',
])(
  'does not report completed actions or unrelated expressions: %s',
  (source) => {
    expect(problems(source, actions)).toEqual([])
  },
)

it.each([
  'panel.innerHTML = `<section ${active ? "" : "hidden"}>Content</section>`;',
  'panel.innerHTML = `<section ${active && "hidden"}>Content</section>`;',
  'panel.innerHTML = ready ? `<section ${active ? "" : "hidden"}></section>` : "<section></section>";',
  'panel.setHTML(`<section style="display: ${active ? "grid" : "none"}">Content</section>`);',
])('rejects native template markup with hidden alternatives: %s', (source) => {
  expect(problems(source, markup)).toEqual([hiddenTemplate])
})

it.each([
  'panel.innerHTML = `<section ${active ? "" : "aria-label=Content"}>Content</section>`;',
  'panel.innerHTML = `<section data-label="${caption}">Content</section>`;',
  'panel.setHTML();',
  'panel.setHTML(...htmlArguments);',
])(
  'handles visible markup and unknown payloads without false positives or crashes: %s',
  (source) => {
    expect(problems(source, markup)).toEqual([])
  },
)

it('keeps already-known markup under the dedicated literal rule', () => {
  expect(
    problems('panel.innerHTML = "<section hidden></section>";', markup),
  ).toEqual([{ ruleId: 'probe/literal', messageId: 'hide' }])
})

it('keeps the interaction recommendation severities blocking and explicit exceptions scoped', () => {
  const rules = Object.assign(
    {},
    ...interactionPolicy.map((policy) => policy.rules),
  )
  const severities = Object.values(rules).map((setting): unknown =>
    Array.isArray(setting) ? setting[0] : setting,
  )

  expect(severities).not.toContain('warn')
  expect(rules['testing-library/prefer-user-event']).toBe('error')
  expect(rules['playwright/no-raw-locators']).toBe('error')
  expect(rules['playwright/no-wait-for-timeout']).toBe('off')
  expect(rules['goonk/no-unawaited-browser-action']).toBe('error')
})
