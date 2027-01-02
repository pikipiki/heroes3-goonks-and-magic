export interface CreatureCandidate {
  readonly nativeId: string
  readonly obligations: readonly unknown[]
  readonly dependencies: readonly string[]
}

export interface MissingDependency {
  nativeId: string
  missing: string[]
  code: string
}

export interface ClosureResult<Candidate extends CreatureCandidate> {
  accepted: Candidate[]
  rejected: Candidate[]
  removed: MissingDependency[]
}

export interface ExperienceRow {
  code: string
  modifier: string
  values: readonly number[]
  line: number
}

export interface ExperienceConflict {
  code: string
  modifier?: string
  line: number
}
