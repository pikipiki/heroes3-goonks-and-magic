const activeSignals = new Set()
export function startWait(duration) {
  const signal = AbortSignal.timeout(duration)
  activeSignals.add(signal)
  const finished = new Promise((resolve) => {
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
