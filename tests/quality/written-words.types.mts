import type { TSESTree } from '@typescript-eslint/utils'

interface NamedExpression {
  readonly type: string
  readonly name?: string
}

export interface Caller {
  readonly callee?: NamedExpression & { readonly object?: NamedExpression }
}

export type TextAncestor =
  | {
      readonly type: 'AssignmentExpression'
      readonly left:
        | {
            readonly type: 'MemberExpression'
            readonly property: {
              readonly type: string
              readonly value?: unknown
            }
          }
        | {
            readonly type: Exclude<
              TSESTree.AssignmentExpression['left']['type'],
              TSESTree.MemberExpression['type']
            >
          }
    }
  | {
      readonly type: Exclude<
        TSESTree.Node['type'],
        TSESTree.AssignmentExpression['type']
      >
    }

export type FontEntry = {
  readonly value: unknown
  readonly parent:
    | { readonly type: 'Property'; readonly key: NamedExpression }
    | {
        readonly type: Exclude<TSESTree.Node['type'], TSESTree.Property['type']>
      }
}

export interface TextMatcher {
  test(value: unknown): boolean
}
