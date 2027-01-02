export interface Revision {
  sha: string
  source: string
}

export interface FileChange {
  path: string
  before: string | null
  after: string | null
}

export interface CaptureInputs {
  readonly full: Iterable<string>
}

export type ReferenceLog = (message: string) => void
