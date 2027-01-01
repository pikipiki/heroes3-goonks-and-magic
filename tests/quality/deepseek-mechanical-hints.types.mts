import type { CompilerOptions } from 'typescript'

export interface DraftContext {
  readonly options: CompilerOptions
  readonly roots: readonly string[]
}

export interface BrowserDraft {
  readonly source: string
  readonly diagnostics: readonly string[]
}

export interface AnnotationHint {
  readonly line: number
  readonly before: string
  readonly after: string
}

export interface MechanicalHints {
  readonly annotations: readonly AnnotationHint[]
  readonly remainingDiagnostics: readonly string[]
}
