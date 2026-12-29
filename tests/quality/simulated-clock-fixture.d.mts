interface HeldConnectionLimit {
  duration: number
  due: number
  expire(): void
}

export function simulateClock(): void

export function holdConnectionLimits(): HeldConnectionLimit[]

export function flushAsync(milliseconds?: number): Promise<void>
