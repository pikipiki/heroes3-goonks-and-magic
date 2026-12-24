const nativeImmediate = globalThis.setImmediate
export const settle = () =>
  new Promise((resolve) => {
    nativeImmediate(resolve)
  })

export function stubGlobals(values) {
  const saved = Object.keys(values).map((name) => [
    name,
    Object.getOwnPropertyDescriptor(globalThis, name),
  ])
  for (const [name, value] of Object.entries(values))
    Object.defineProperty(globalThis, name, {
      configurable: true,
      writable: true,
      value,
    })
  return () => {
    for (const [name, descriptor] of saved)
      if (descriptor) Object.defineProperty(globalThis, name, descriptor)
      else delete globalThis[name]
  }
}

export function createClock({ rounds = 1 } = {}) {
  const clock = { now: 0 }
  let queue = []
  let last = 0
  const plan = (duration, action) => {
    queue.push({ due: clock.now + duration, order: ++last, action })
    return last
  }
  const timeout = (duration) => {
    const controller = new AbortController()
    const reason = new DOMException('Time limit reached', 'TimeoutError')
    plan(duration, () => controller.abort(reason))
    return controller.signal
  }
  const isDue = (end) => queue.some(({ due }) => due <= end)
  async function runUntil(end) {
    for (;;) {
      await settle()
      for (let round = 1; round < rounds && !isDue(end); round++) await settle()
      queue.sort((one, two) => one.due - two.due || one.order - two.order)
      if (!queue.length || queue[0].due > end) break
      const { due, action } = queue.shift()
      clock.now = due
      action()
    }
    clock.now = Math.max(clock.now, end)
  }
  const nativeTimeout = AbortSignal.timeout
  function install(values) {
    const restore = stubGlobals({
      setTimeout: (action, duration) => plan(duration, action),
      clearTimeout: (order) => {
        queue = queue.filter((entry) => entry.order !== order)
      },
      performance: { now: () => clock.now },
      ...values,
    })
    const nativeNow = Date.now
    Date.now = () => clock.now
    AbortSignal.timeout = timeout
    return () => {
      restore()
      Date.now = nativeNow
      AbortSignal.timeout = nativeTimeout
    }
  }
  return Object.assign(clock, { plan, runUntil, install })
}
