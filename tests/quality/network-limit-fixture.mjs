import { vi } from 'vitest'

export function controlNetworkLimits() {
  const limits = []
  vi.spyOn(AbortSignal, 'timeout').mockImplementation((duration) => {
    const controller = new AbortController()
    limits.push({
      duration,
      signal: controller.signal,
      expire: () =>
        controller.abort(
          new DOMException('Time limit reached', 'TimeoutError'),
        ),
    })
    return controller.signal
  })
  return limits
}

async function expireNext(limits, duration) {
  const limit = await vi.waitFor(() => {
    const running = limits.findLast(
      ({ signal, duration: planned }) =>
        planned === duration && !signal.aborted,
    )
    if (!running) throw new Error(`No running limit of ${duration} ms`)
    return running
  })
  limit.expire()
  await Promise.resolve()
}

export async function passLimits(limits) {
  for (const { signal, expire } of limits) if (!signal.aborted) expire()
  await Promise.resolve()
}

export async function reachLimit(limits, ...durations) {
  for (const duration of durations) await expireNext(limits, duration)
}
