export interface WatchedSignal {
  abort?: () => void
  addEventListener(name: 'abort', listener: () => void): void
}

export interface TimerSource {
  timeout(duration: number): WatchedSignal
}

export interface WatchedTimers {
  signals: WeakRef<WatchedSignal>[]
  forget: () => void
}
