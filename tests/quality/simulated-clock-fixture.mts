import { vi } from 'vitest'

import type { HeldConnectionLimit } from './simulated-clock-fixture.types.mts'

const connectionLimits = new Set([30000, 90000])
let limits: HeldConnectionLimit[] = []
let heldLimits: HeldConnectionLimit[] | undefined

export function simulateClock(): void {
  vi.useFakeTimers()
  limits = []
  heldLimits = undefined
  vi.spyOn(AbortSignal, 'timeout').mockImplementation((duration) => {
    const controller = new AbortController()
    const reason = new DOMException('Time limit reached', 'TimeoutError')
    const limit = {
      duration,
      due: performance.now() + duration,
      expire: () => controller.abort(reason),
    }
    if (heldLimits && connectionLimits.has(duration)) heldLimits.push(limit)
    else limits.push(limit)
    return controller.signal
  })
}

export function holdConnectionLimits(): HeldConnectionLimit[] {
  heldLimits = []
  return heldLimits
}

const advanceTo: (
  time: number,
) => ReturnType<typeof vi.advanceTimersByTimeAsync> = (time) =>
  vi.advanceTimersByTimeAsync(Math.max(0, time - performance.now()))

function takeLimit(end: number): HeldConnectionLimit | undefined {
  const [next] = limits.toSorted((one, two) => one.due - two.due)
  if (!next || next.due > end) return
  limits.splice(limits.indexOf(next), 1)
  return next
}

async function advanceUntil(end: number): Promise<void> {
  await advanceTo(performance.now())
  let next = takeLimit(end)
  if (!next) {
    await advanceTo(end)
    next = takeLimit(end)
  }
  if (!next) return
  await advanceTo(next.due)
  next.expire()
  await advanceUntil(end)
}

export async function flushAsync(milliseconds = 50): Promise<void> {
  await advanceUntil(performance.now() + milliseconds)
  await Promise.resolve()
  await Promise.resolve()
}
