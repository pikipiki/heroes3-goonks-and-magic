export interface GuardEdit {
  readonly start: number
  readonly end: number
  readonly text: string
}

export interface TrustedInitialCalls {
  readonly expect: boolean
  readonly assert: boolean
  readonly within: boolean
}
