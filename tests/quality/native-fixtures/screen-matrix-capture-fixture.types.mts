export interface ScreenCaptureOptions {
  readonly cwd: string
  readonly label: string
  readonly destination: string
  readonly env: {
    readonly UI_CAPTURE_DIR: string
    readonly UI_CAPTURE_ALL: string
    readonly UI_COMPARE_BASELINE: string
    readonly UI_MATRIX_CAPTURE_SOURCE: string
    readonly UI_CASES: string
    readonly UI_LANGUAGE: string
    readonly UI_SIZE: string
    readonly UI_DEPENDENCY_DIR?: string
    readonly GOONK_FIXTURE_BAD_REFERENCE?: string
    readonly GOONK_FIXTURE_CHANGED?: string
  }
}
