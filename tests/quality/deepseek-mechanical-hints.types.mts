export interface AnnotationHint {
  readonly line: number
  readonly before: string
  readonly after: string
}

export interface MechanicalHints {
  readonly annotations: readonly AnnotationHint[]
  readonly remainingDiagnostics: readonly string[]
}
