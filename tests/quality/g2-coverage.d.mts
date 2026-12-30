export interface ProofControl {
  readonly name: string
  readonly job: string
  readonly step?: string
  readonly suite?: string
  readonly replayed?: boolean
  readonly sources: readonly string[]
  readonly content: readonly string[]
}

interface ProofChoice {
  readonly pages?: string
  readonly replay?: string
}

export interface Variant {
  readonly entry: string
  readonly variant: string
}

export interface ProofReview {
  readonly suite?: string | undefined
  readonly revision?: string | undefined
  readonly images?: readonly string[] | undefined
  readonly decision?: string | undefined
}

export interface ProofRegistry {
  readonly sources: readonly string[]
  readonly reviews: readonly ProofReview[]
  readonly comparators: Readonly<Record<string, readonly string[]>>
  readonly pages: Readonly<
    Record<
      string,
      {
        readonly job: string
        readonly step: string
        readonly suite?: string
        readonly comparator?: string
        readonly sources?: readonly string[]
      }
    >
  >
  readonly witnesses: readonly {
    readonly name: string
    readonly script: string
    readonly sources?: readonly string[]
  }[]
  readonly variants: readonly (Variant & {
    readonly proofs: readonly ProofChoice[]
  })[]
}

interface ReplayEvidence {
  readonly mode?: string
  readonly reference?: string
  readonly candidate?: string
}

export interface ProofRun {
  readonly id: number
  readonly sha: string
  readonly conclusion?: string
  readonly jobs: readonly {
    readonly id?: number
    readonly name: string
    readonly conclusion?: string
    readonly steps: readonly {
      readonly name: string
      readonly conclusion?: string
    }[]
  }[]
  readonly evidence?: ReplayEvidence | undefined
  readonly log?: string | undefined
}

export interface ProofChecks {
  readonly isFresh: (sha: string, sources: readonly string[]) => boolean
  readonly compareContent: (
    reference: string,
    sha: string,
    sources: readonly string[],
  ) => string
  readonly revision: string
  readonly readRecord: (
    run: ProofRun,
    job: string,
  ) =>
    | {
        readonly reference: string
        readonly declared: readonly string[]
      }
    | undefined
}

type ProofStatus = 'proven' | 'stale' | 'review' | 'missing'

interface ProofObservation {
  readonly status: ProofStatus
  readonly run?: number
  readonly sha?: string
  readonly conclusion?: string
  readonly reference?: string
  readonly content?: string
  readonly reviewed?: boolean
}

export function resolveControl(
  registry: ProofRegistry,
  proof: ProofChoice,
): ProofControl

export function replayRefusal(
  run: Pick<ProofRun, 'sha' | 'evidence'>,
  revision: string,
): string | undefined

export function observeControl(
  control: ProofControl,
  runs: readonly ProofRun[],
  context: ProofChecks & { readonly reviews: readonly ProofReview[] },
): ProofObservation

export function coverVariants(
  input: ProofChecks & {
    readonly catalogue: readonly Variant[]
    readonly registry: ProofRegistry
    readonly runs: readonly ProofRun[]
  },
): {
  readonly ok: boolean
  readonly counts: Readonly<Record<ProofStatus, number>>
  readonly unknown: readonly string[]
  readonly variants: readonly (Variant & {
    readonly status: ProofStatus | undefined
    readonly proofs: readonly (ProofObservation & {
      readonly control: string
    })[]
  })[]
}

export function runCoverage(
  args: readonly string[],
  execute: (command: string, args: readonly string[]) => string | Buffer,
  readJson: (path: string) =>
    | ProofRegistry
    | {
        readonly screens: readonly {
          readonly id: string
          readonly variants: readonly string[]
        }[]
      },
): { readonly passed: boolean; readonly text: string }
