const activeSignals = new Set<AbortSignal>()

export interface TimedWait {
  readonly finished: Promise<void>
  readonly cancel: () => void
}

export function startWait(duration: number): TimedWait {
  const signal = AbortSignal.timeout(duration)
  activeSignals.add(signal)
  const finished = new Promise<void>((resolve) => {
    signal.addEventListener(
      'abort',
      () => {
        if (activeSignals.delete(signal)) resolve()
      },
      { once: true },
    )
  })
  return {
    finished,
    cancel: () => {
      activeSignals.delete(signal)
    },
  }
}
