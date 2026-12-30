interface ConcealmentIdentity {
  readonly file: string
  readonly scope: string
  readonly declaration: string
}

interface ConcealmentFinding extends ConcealmentIdentity {
  readonly line: number
}

interface ConcealmentException extends ConcealmentIdentity {
  readonly reason?: string | undefined
}

export const exceptionsPath: 'tests/quality/concealment-exceptions.json'

export function reviewConcealments(
  findings: readonly ConcealmentFinding[],
  exceptions: readonly ConcealmentException[],
  previous: readonly ConcealmentException[] | null,
): string[]

export function inspectConcealments(
  root: string,
  requestedBase?: string,
): string[]
