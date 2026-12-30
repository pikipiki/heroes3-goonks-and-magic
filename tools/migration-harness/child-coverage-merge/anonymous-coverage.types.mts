interface CoverageRange {
  readonly startOffset: number
  readonly endOffset: number
}

interface ObservedFunction {
  readonly functionName: string
  readonly ranges?: readonly CoverageRange[]
}

export interface ObservedScript {
  readonly url: string
  readonly scriptId?: unknown
  readonly functions?: ObservedFunction[] | undefined
}

export interface AnonymousRecord {
  readonly scriptId: string
  readonly sha256: string
}
