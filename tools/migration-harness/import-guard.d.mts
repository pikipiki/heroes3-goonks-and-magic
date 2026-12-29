interface ImportValidationResult {
  readonly path: string
  readonly sha256: string
  readonly imports: number
}

export function validateCandidateImports(
  compiler: unknown,
  manifest: unknown,
  candidates: unknown,
): [ImportValidationResult, ...ImportValidationResult[]]
