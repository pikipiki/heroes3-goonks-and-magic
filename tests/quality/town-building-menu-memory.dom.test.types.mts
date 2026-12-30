export interface LoadSignal {
  abort?: () => void
  addEventListener(name: 'abort', listener: () => void): void
}
