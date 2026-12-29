interface NetworkLimit {
  readonly duration: number
  readonly signal: AbortSignal
  readonly expire: () => void
}

export function controlNetworkLimits(): NetworkLimit[]
export function passLimits(limits: readonly NetworkLimit[]): Promise<void>
export function reachLimit(
  limits: readonly NetworkLimit[],
  ...durations: number[]
): Promise<void>
