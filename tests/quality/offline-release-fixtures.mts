import { vi } from 'vitest'

import type {
  FakeBrowser,
  FakeBrowserDraft,
  FakeBrowserOptions,
  FakeDocument,
  FakeRegistration,
  FakeRegistrationOptions,
  FakeServiceWorker,
  WorkerMessage,
} from './offline-release-fixtures.types.mts'
import type { Mock } from 'vitest'

export class FakeWorker extends EventTarget {
  declare state: ServiceWorkerState
  declare postMessage: Mock<WorkerMessage>

  constructor(state: ServiceWorkerState) {
    super()
    this.state = state
    this.postMessage = vi.fn<WorkerMessage>()
  }

  become(state: ServiceWorkerState): void {
    this.state = state
    this.dispatchEvent(new Event('statechange'))
  }
}

export function fakeRegistration(
  options?: FakeRegistrationOptions,
): FakeRegistration

export function fakeRegistration({
  waiting = null,
  installing = null,
}: FakeRegistrationOptions = {}): EventTarget & Partial<FakeRegistration> {
  const registration: EventTarget & Partial<FakeRegistration> =
    new EventTarget()
  registration.waiting = waiting
  registration.installing = installing
  registration.update = vi.fn(() => Promise.resolve())
  return registration
}

export function stubBrowser(options?: FakeBrowserOptions): FakeBrowser

export function stubBrowser({
  registration,
  controller = { id: 'old' },
  online = true,
  isolated = true,
  getRegistration,
}: FakeBrowserOptions = {}): FakeBrowserDraft {
  const serviceWorker: EventTarget & Partial<FakeServiceWorker> =
    new EventTarget()
  serviceWorker.controller = controller
  serviceWorker.register = vi.fn(() =>
    registration instanceof Error
      ? Promise.reject(registration)
      : Promise.resolve(registration),
  )
  serviceWorker.getRegistration =
    getRegistration ?? vi.fn(() => Promise.resolve(registration))
  const reload = vi.fn<() => void>()
  const doc: EventTarget & Partial<FakeDocument> = new EventTarget()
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
    switchController(): void {
      serviceWorker.controller = { id: 'new' }
      serviceWorker.dispatchEvent(new Event('controllerchange'))
    },
  }
}

export function acceptOn(worker: FakeWorker, answer = true): void {
  worker.postMessage.mockImplementation((message, [port]) => {
    port.postMessage(answer)
  })
}
