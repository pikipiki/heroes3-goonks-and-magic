export interface ComparisonRequest {
  images: string[]
  recaptureCandidate: (directory: string, screens: Set<string>) => Promise<void>
  recaptureReference: (directory: string, screens: Set<string>) => Promise<void>
}
