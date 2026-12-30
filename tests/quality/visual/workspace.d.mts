interface Revision {
  sha: string
  source: string
}

interface FileChange {
  path: string
  before: string | null
  after: string | null
}

export function cacheRoot(): string

export function git(root: string, ...args: string[]): string

export function resolveBase(root: string, requested?: string | null): Revision

export function captureFingerprint(
  root: string,
  tooling: { readonly full: Iterable<string> },
): string

export function fileChanges(
  root: string,
  from: string,
  target?: string | null,
): FileChange[]

export function prepareReference(
  root: string,
  revisionId: string,
  writeLog?: (message: string) => void,
): string
