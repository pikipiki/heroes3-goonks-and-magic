interface VisualFailure {
  file: string
  changedPixels: number
}

interface ClassifiedVisualFailure extends VisualFailure {
  unstable: boolean
  repeatPixels: number
}

type VisualRecapture = (screens: ReadonlySet<string>) => Promise<void> | void

interface VisualRecaptureOptions {
  screenOf: (filename: string) => string
  recapture: VisualRecapture
  compare: (filename: string) => Promise<number>
}

export function classifyFailures(
  failures: readonly [],
  options: Pick<VisualRecaptureOptions, 'recapture'>,
): Promise<ClassifiedVisualFailure[]>

export function classifyFailures(
  failures: readonly VisualFailure[],
  options: VisualRecaptureOptions,
): Promise<ClassifiedVisualFailure[]>

export function describeFailure(failure: ClassifiedVisualFailure): string

export function recheckCachedReference(
  failures: readonly Pick<ClassifiedVisualFailure, 'file' | 'unstable'>[],
  options: VisualRecaptureOptions,
): Promise<Map<string, number>>
