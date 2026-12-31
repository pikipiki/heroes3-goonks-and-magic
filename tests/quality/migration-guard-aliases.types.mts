import type {
  Expression,
  IfStatement,
  SourceFile,
  VariableStatement,
} from 'typescript'

export interface GuardEdit {
  readonly start: number
  readonly end: number
  readonly text: string
}

export interface TrustedInitialCalls {
  readonly expect: boolean
  readonly assert: boolean
  readonly within: boolean
  readonly json: boolean
  readonly buffer: boolean
  readonly objectKeys: boolean
}

export type ActionAliasEdits = (
  previous: SourceFile,
  proposed: SourceFile,
  statement: VariableStatement,
  selected: ReadonlySet<IfStatement>,
  action: Expression,
) => GuardEdit[]
