import type { CallExpression, Expression, StringLiteral } from 'typescript'

export interface RequiredCall extends CallExpression {
  readonly arguments: CallExpression['arguments'] &
    readonly [Expression, StringLiteral]
}
