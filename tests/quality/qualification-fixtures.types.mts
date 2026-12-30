export interface ComparisonFixture {
  readonly part: string
  readonly suite: string
  readonly images: readonly string[]
  readonly captured: readonly string[]
  readonly compared: boolean
  readonly passed: boolean
  readonly differences: number
  readonly job: number
  readonly revision: string
  readonly reference: string
  readonly declared: readonly string[]
}

export interface QualificationCheckFixture {
  readonly name: string
  readonly revision: string
  readonly reference: string
  readonly declared: readonly string[]
  readonly fingerprint: string
  readonly temporaryBootDifferences: number | null
  readonly checks: readonly string[]
}

export interface QualificationRunFixture {
  readonly id: number
  readonly head_sha: string
  readonly path: string
  readonly event: string
  readonly status: string
  readonly conclusion: string
  readonly head_branch: string
  readonly repository: { readonly full_name: string }
  readonly head_repository: { readonly full_name: string }
}
