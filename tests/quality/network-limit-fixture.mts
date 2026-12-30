import { vi } from 'vitest'

import type { NetworkLimit } from './network-limit-fixture.types.mts'

export function controlNetworkLimits(): NetworkLimit[] {
  const limits: NetworkLimit[] = []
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

async function expireNext(
  limits: readonly NetworkLimit[],
  duration: number,
): Promise<void> {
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

export async function passLimits(
  limits: readonly NetworkLimit[],
): Promise<void> {
  for (const { signal, expire } of limits) if (!signal.aborted) expire()
  await Promise.resolve()
}

export async function reachLimit(
  limits: readonly NetworkLimit[],
  ...durations: number[]
): Promise<void> {
  for (const duration of durations) await expireNext(limits, duration)
}
