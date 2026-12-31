import type { Rule } from 'eslint'

export type RestrictedRule = Rule.RuleModule & {
  readonly meta: NonNullable<Rule.RuleModule['meta']>
}
