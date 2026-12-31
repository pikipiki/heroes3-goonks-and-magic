export interface Failure {
  readonly file: string
  readonly changedPixels: number
}

export interface ClassifiedFailure extends Failure {
  readonly unstable: boolean
  readonly repeatPixels: number
}

export interface CaptureChecks {
  readonly screenOf: (file: string) => string
  readonly recapture: (screens: ReadonlySet<string>) => void | Promise<void>
  readonly compare: (file: string) => Promise<number>
}

export type CaptureOptions = Pick<CaptureChecks, 'recapture'> &
  Partial<CaptureChecks>
