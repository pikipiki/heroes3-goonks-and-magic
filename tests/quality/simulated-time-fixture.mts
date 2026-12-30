import { vi } from 'vitest'

import type { SimulatedWait } from './simulated-time-fixture.types.mts'

let waits: SimulatedWait[] = []

export function simulateTime(): void {
  waits = []
  vi.useFakeTimers()
  vi.spyOn(AbortSignal, 'timeout').mockImplementation((duration) => {
    const controller = new AbortController()
    waits.push({ due: Date.now() + duration, controller })
    return controller.signal
  })
}

export async function passTime(duration: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(duration)
  const reached = waits.filter(({ due }) => due <= Date.now())
  waits = waits.filter((wait) => !reached.includes(wait))
  for (const { controller } of reached) controller.abort()
  await Promise.resolve()
}
