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
