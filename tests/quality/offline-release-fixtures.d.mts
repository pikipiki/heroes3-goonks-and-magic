import type { Mock } from 'vitest'

export class FakeWorker extends EventTarget {
  constructor(state: ServiceWorkerState)
  state: ServiceWorkerState
  postMessage: Mock<(message: unknown, transfer: MessagePort[]) => void>
  become(state: ServiceWorkerState): void
}

interface FakeRegistration extends EventTarget {
  waiting: FakeWorker | null
  installing: FakeWorker | null
  update: Mock<() => Promise<void>>
}

interface FakeRegistrationOptions {
  waiting?: FakeWorker | null
  installing?: FakeWorker | null
}

type FakeRegistrationResult = FakeRegistration | Error | undefined
type FindRegistration = () => Promise<FakeRegistrationResult>

interface FakeController {
  id: string
}

interface OfflineBrowserOptions {
  registration?: FakeRegistrationResult
  controller?: FakeController | null
  online?: boolean
  isolated?: boolean
  getRegistration?: FindRegistration
}

interface FakeWorkerContainer extends EventTarget {
  controller: FakeController | null
  register: Mock<
    (
      script: URL,
      options: RegistrationOptions,
    ) => Promise<FakeRegistration | undefined>
  >
  getRegistration: FindRegistration
}

interface FakeOfflineDocument extends EventTarget {
  visibilityState: DocumentVisibilityState
}

interface OfflineBrowserFixture {
  serviceWorker: FakeWorkerContainer
  reload: Mock<() => void>
  doc: FakeOfflineDocument
  win: EventTarget
  switchController(): void
}

export function fakeRegistration(
  options?: FakeRegistrationOptions,
): FakeRegistration

export function stubBrowser(
  options?: OfflineBrowserOptions,
): OfflineBrowserFixture

export function acceptOn(worker: FakeWorker, answer?: boolean): void
