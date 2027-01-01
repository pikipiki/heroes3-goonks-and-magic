type RecaptureScreens = (
  directory: string,
  screens: ReadonlySet<string>,
) => Promise<void> | void

export interface MatrixComparisonOptions {
  readonly output: string
  readonly suite: string
  readonly images: readonly string[]
  readonly recaptureCandidate: RecaptureScreens
  readonly recaptureReference: RecaptureScreens
}

export interface ComparisonFolders {
  readonly freshReference: string
  readonly actual: string
  readonly differences: string
}
