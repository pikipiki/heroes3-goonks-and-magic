import { vi } from 'vitest'

export class FakeWorker extends EventTarget {
  constructor(state) {
    super()
    this.state = state
    this.postMessage = vi.fn()
  }

  become(state) {
    this.state = state
    this.dispatchEvent(new Event('statechange'))
  }
}

export function fakeRegistration({ waiting = null, installing = null } = {}) {
  const registration = new EventTarget()
  registration.waiting = waiting
  registration.installing = installing
  registration.update = vi.fn(() => Promise.resolve())
  return registration
}

export function stubBrowser({
  registration,
  controller = { id: 'old' },
  online = true,
  isolated = true,
  getRegistration,
} = {}) {
  const serviceWorker = new EventTarget()
  serviceWorker.controller = controller
  serviceWorker.register = vi.fn(() =>
    registration instanceof Error
      ? Promise.reject(registration)
      : Promise.resolve(registration),
  )
  serviceWorker.getRegistration =
    getRegistration ?? vi.fn(() => Promise.resolve(registration))
  const reload = vi.fn()
  const doc = new EventTarget()
  doc.visibilityState = 'visible'
  const win = new EventTarget()
  vi.stubGlobal('navigator', { serviceWorker, onLine: online })
  vi.stubGlobal('crossOriginIsolated', isolated)
  vi.stubGlobal('location', { reload })
  vi.stubGlobal('document', doc)
  vi.stubGlobal('window', win)
  return {
    serviceWorker,
    reload,
    doc,
    win,
    switchController() {
      serviceWorker.controller = { id: 'new' }
      serviceWorker.dispatchEvent(new Event('controllerchange'))
    },
  }
}

export function acceptOn(worker, answer = true) {
  worker.postMessage.mockImplementation((message, [port]) => {
    port.postMessage(answer)
  })
}
