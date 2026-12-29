import type { TSESLint } from '@typescript-eslint/utils'

export interface LintBaseline {
  readonly eslint: Record<string, Record<string, { count: number }>>
  readonly writing: Record<string, number>
  readonly structure: Record<string, number>
  readonly readability: Record<string, number>
}

export interface MechanicalLint {
  readonly eslint: TSESLint.ESLint
  readonly baseline: LintBaseline
}
