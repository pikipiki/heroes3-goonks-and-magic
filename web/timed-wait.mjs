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
export function createTimer(duration, action) {
  let cancel
  return {
    get running() {
      return cancel !== undefined
    },
    start() {
      const wait = startWait(duration)
      cancel = wait.cancel
      void wait.finished.then(action)
    },
    stop() {
      cancel?.()
      cancel = undefined
    },
  }
}
