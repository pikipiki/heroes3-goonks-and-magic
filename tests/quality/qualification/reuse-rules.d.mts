export interface EvidencePin {
  run: number
  sha: string
}

export interface EvidenceContext {
  sha: string
  reference: string
  declared: readonly string[]
}

interface RunOwner {
  full_name: string
}

interface QualificationFacts {
  run: {
    id: number
    head_sha: string
    path: string
    event: string
    status: string
    conclusion: string
    head_branch: string | undefined
    repository: RunOwner
    head_repository: RunOwner | null
  }
  jobs: readonly { name: string; conclusion: string }[]
  pin: EvidencePin
  repository: string
}

export interface QualificationArtifact {
  id: number
  name: string
  created_at?: string
  expired: boolean
  digest: string | undefined
  workflow_run: { id: number; head_sha: string } | null | undefined
}

interface Comparison {
  part: string
  suite: string
  revision: string
  reference: string
  declared: readonly string[]
  images: readonly string[]
  captured: readonly string[]
  passed: boolean
  compared: boolean
  differences: number | undefined
}

interface Journey {
  revision: string
  checks: readonly string[]
}

export interface EngineCheck extends Journey {
  name: string
  fingerprint: string
}

export interface PackageCheck extends EngineCheck {
  reference: string
  declared: readonly string[]
  temporaryBootDifferences: unknown
}

export function browserDriverRefusals(
  paths: readonly string[],
  referencesDriver: (path: string) => boolean,
): string[]

export function readEvidencePin(workflow: string): EvidencePin
export function withoutEvidencePins(workflow: string): string
export function changeRefusals(
  paths: readonly string[],
  workflows: { qualified: string; published: string } | Record<string, never>,
): string[]

export function runRefusals(facts: QualificationFacts): string[]
export function findArtifact(
  artifacts: readonly QualificationArtifact[],
  name: string,
  pin: EvidencePin,
): { id: number; digest: string }

export function comparisonRefusals(
  records: readonly Comparison[],
  context: EvidenceContext,
): string[]

export function suiteRefusals(
  suite: string,
  records: readonly Comparison[],
  declared: readonly string[],
): string[]

export function journeyRefusals(
  journey: string,
  checks: readonly Journey[],
  context: Pick<EvidenceContext, 'sha'>,
): string[]

export function engineRefusals(
  checks: readonly EngineCheck[],
  expected: readonly string[],
  context: Pick<EvidenceContext, 'sha'>,
): string[]

export function packagedRefusals(
  checks: readonly PackageCheck[],
  expected: readonly string[],
  context: EvidenceContext,
): string[]
