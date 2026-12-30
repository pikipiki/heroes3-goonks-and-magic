export interface NetworkLimit {
  readonly duration: number
  readonly signal: AbortSignal
  readonly expire: () => void
}
