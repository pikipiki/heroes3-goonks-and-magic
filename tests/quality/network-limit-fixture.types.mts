export interface NetworkLimit {
  readonly duration: number
  readonly signal: AbortSignal
  readonly expire: () => void
}

export interface SignalDouble {
  abort?: () => void
  addEventListener(
    name: 'abort',
    listener: () => void,
    options?: { once: boolean },
  ): void
}

export interface SignalClock {
  timeout(duration: number): SignalDouble
}
