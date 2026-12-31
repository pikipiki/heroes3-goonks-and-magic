import type { Mock } from 'vitest'
import type { HostedRuntime } from '../../src/browser/engine/engine-gate.mts'
import type { mountHostedTurnNotifications } from '../../web/hosted-turn-notifications.mjs'

export type HostedListeners = Record<string, (() => void) | undefined>
type JoinListener = () => void

export interface MockHostedRuntime extends HostedRuntime {
  readonly _vcmiJoinHostedMatch: Mock<JoinListener>
}

export interface RuntimeFixture {
  runtime: MockHostedRuntime
  listeners: HostedListeners
}

export interface MockJsonResponse<Payload> {
  ok: boolean
  status: number
  json(): Promise<Payload>
  text(): Promise<string | undefined>
}

export interface HostedFixtureOptions {
  endpoint?: string | null | undefined
  poolEndpoint?: string | null | undefined
  key?: string | null | undefined
  language?: string | undefined
  onJoining?: JoinListener | undefined
  requested?: string | null | undefined
}

export interface DefaultHostedFixtureOptions extends HostedFixtureOptions {
  endpoint?: `http://${string}` | `https://${string}` | undefined
  key?: undefined
  onJoining?: undefined
}

type HostedController = ReturnType<typeof mountHostedTurnNotifications>

export interface HostedFixture {
  container: HTMLDivElement
  controller: HostedController
  onJoining: JoinListener
}

export interface DefaultHostedFixture extends HostedFixture {
  controller: NonNullable<HostedController>
  onJoining: Mock<JoinListener>
}

export interface HostedAlertsFixture extends HostedFixture {
  controller: NonNullable<HostedController>
  alerts: HTMLButtonElement | undefined
}

export interface PresenceLabels {
  connected: string
  computers: string
  hostOnly: string
  unavailable: string
  forget: string
  removed: string
}

export interface HostedRequest {
  method: string
  headers: Record<string, string>
}

export type DeleteRequest = (
  address: string,
  headers: Record<string, string>,
) => Promise<unknown>

export interface PendingJoin {
  container: HTMLDivElement
  controller: NonNullable<HostedController>
  join: HTMLButtonElement
  requests: { attempt: string | null; result: string | null }[]
  runtime: MockHostedRuntime
}

export type CreationRequest = (
  { method: 'POST'; body: string } | { method?: 'GET' }
) & { headers?: Record<string, string> }

export type AlertCheck = (
  address: string | URL,
  options?: RequestInit,
) => Promise<MockJsonResponse<unknown>>

export type ErrorFetch = Mock<
  (
    address: string | URL,
    options?: RequestInit,
  ) => Promise<Pick<MockJsonResponse<unknown>, 'ok' | 'status' | 'json'>>
>
