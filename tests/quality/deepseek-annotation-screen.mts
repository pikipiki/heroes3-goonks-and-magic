import { executableLengthProblems } from './typed-function-length.mts'

export { executableLengthProblems }

const MAX_DIAGNOSTICS = 20
const FUNCTION_RULE = 'max-lines-per-function'
const STRUCTURAL = [
  'max-lines',
  FUNCTION_RULE,
  'no-nested-ternary',
  'no-restricted-syntax',
  'id-length',
  '@typescript-eslint/no-floating-promises',
]

export function annotationBlockers(
  input: string,
  diagnostics: number,
  lint: readonly string[],
  formatted: string | undefined,
): string[] {
  if (formatted === undefined) {
    return ['syntax-or-fidelity']
  }

  const blockers: string[] = []
  if (diagnostics > MAX_DIAGNOSTICS) {
    blockers.push('too-many-diagnostics')
  }

  if (diagnostics === 0) {
    blockers.push('local-review')
  }

  for (const rule of STRUCTURAL) {
    const prefix = input + ' ' + rule + ':'
    if (lint.some((message) => message.startsWith(prefix))) {
      blockers.push(rule)
    }
  }

  if (lint.includes(input.replace(/\.mjs$/u, '.mts') + ': no lint result')) {
    blockers.push('missing-lint')
  }

  if (executableLengthProblems(formatted).length) {
    blockers.push('executable-function-length')
  }

  return blockers
}
