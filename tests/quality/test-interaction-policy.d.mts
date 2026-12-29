import type { Linter, Rule } from 'eslint'

export type TestRuleEntries = Record<string, Linter.RuleEntry>

interface TestInteractionConfig extends Linter.Config {
  rules: TestRuleEntries
}

export const testInteractionRules: {
  'no-browser-test-bypass': Rule.RuleModule
  'no-dom-test-bypass': Rule.RuleModule
  'no-unawaited-browser-action': Rule.RuleModule
}

export const interactionPolicy: [
  TestInteractionConfig,
  ...TestInteractionConfig[],
]
