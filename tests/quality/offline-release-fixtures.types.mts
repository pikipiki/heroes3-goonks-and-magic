import type { Mock } from 'vitest'
import type { FakeWorker } from './offline-release-fixtures.mts'

export type WorkerMessage = (message: unknown, ports: [MessagePort]) => void

export interface FakeRegistrationOptions {
  waiting?: FakeWorker | null
  installing?: FakeWorker | null
}

export interface FakeRegistration extends EventTarget {
  waiting: FakeWorker | null
  installing: FakeWorker | null
  update: Mock<() => Promise<void>>
}

interface FakeController {
  id: string
}

type RegistrationResult = FakeRegistration | Error | undefined

type GetRegistration = () => Promise<RegistrationResult>

export interface FakeBrowserOptions {
  registration?: RegistrationResult
  controller?: FakeController | null
  online?: boolean
  isolated?: boolean
  getRegistration?: GetRegistration
}

export interface FakeServiceWorker extends EventTarget {
  controller: FakeController | null
  register: Mock<GetRegistration>
  getRegistration: GetRegistration
}

export interface FakeDocument extends EventTarget {
  visibilityState: DocumentVisibilityState
}

export interface FakeBrowserDraft {
  serviceWorker: EventTarget & Partial<FakeServiceWorker>
  reload: Mock<() => void>
  doc: EventTarget & Partial<FakeDocument>
  win: EventTarget
  switchController: () => void
}

export interface FakeBrowser extends FakeBrowserDraft {
  serviceWorker: FakeServiceWorker
  doc: FakeDocument
}
