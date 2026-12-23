import { vi } from 'vitest'

export class FakeSocket {
  listeners = { message: new Set(), close: new Set() }
  send = vi.fn()
  close = vi.fn()

  addEventListener(name, listener, { signal }) {
    this.listeners[name].add(listener)
    signal.addEventListener('abort', () =>
      this.listeners[name].delete(listener),
    )
  }

  receive(data) {
    for (const listener of this.listeners.message) listener({ data })
  }

  drop(code) {
    for (const listener of this.listeners.close) listener({ code })
  }
}

export const socketFiles = (sockets) => ({
  getStream: (descriptor) => ({
    node: { sock: { peers: { peer: { socket: sockets[descriptor] } } } },
  }),
})

export function watchPage() {
  const listeners = new Map()
  const page = { hidden: false, online: true }
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => page.hidden)
  vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => page.online)
  for (const target of [window, document]) {
    const listen = target.addEventListener.bind(target)
    vi.spyOn(target, 'addEventListener').mockImplementation(
      (name, listener, options) => {
        listen(name, listener, options)
        if (!options?.signal) return
        const known = listeners.get(name) ?? new Set()
        listeners.set(name, known.add(listener))
        options.signal.addEventListener('abort', () => known.delete(listener))
      },
    )
  }
  const tell = (name) => {
    for (const listener of [...(listeners.get(name) ?? [])]) listener()
  }
  return {
    lose() {
      page.online = false
      tell('offline')
    },
    regain() {
      page.online = true
      tell('online')
    },
    show(visible) {
      page.hidden = !visible
      tell('visibilitychange')
    },
  }
}
