import type { Rule } from 'eslint'

export function restrictIdentifier(
  identifier: string | readonly string[],
  message: string,
): Rule.RuleModule & {
  readonly meta: NonNullable<Rule.RuleModule['meta']>
}
