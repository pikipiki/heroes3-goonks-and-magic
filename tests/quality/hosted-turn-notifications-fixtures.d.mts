export {
  flushAsync,
  holdConnectionLimits,
  simulateClock,
} from './simulated-clock-fixture.mjs'

import type { Mock } from 'vitest'
import type { HostedRuntime } from '../../src/browser/engine/engine-gate.mts'
import type { mountHostedTurnNotifications } from '../../web/hosted-turn-notifications.mjs'

export const matchId: string
export const secondMatchId: string
export const shortCode: string
export const legacyCode: string
export const publicKey: string
export const defaultEndpoint: string
export const defaultPool: string
export const storageKey: string

type HostedListeners = Record<string, (() => void) | undefined>
type JoinListener = () => void

interface MockHostedRuntime extends HostedRuntime {
  readonly _vcmiJoinHostedMatch: Mock<JoinListener>
}

interface RuntimeFixture {
  runtime: MockHostedRuntime
  listeners: HostedListeners
}

interface MockJsonResponse<Payload> {
  ok: boolean
  status: number
  json(): Promise<Payload>
  text(): Promise<string | undefined>
}

interface HostedFixtureOptions {
  endpoint?: string | null | undefined
  poolEndpoint?: string | null | undefined
  key?: string | null | undefined
  language?: string | undefined
  onJoining?: JoinListener | undefined
  requested?: string | null | undefined
}

interface DefaultHostedFixtureOptions extends HostedFixtureOptions {
  endpoint?: undefined
  key?: undefined
  onJoining?: undefined
}

type HostedController = ReturnType<typeof mountHostedTurnNotifications>

interface HostedFixture {
  container: HTMLDivElement
  controller: HostedController
  onJoining: JoinListener
}

interface DefaultHostedFixture extends HostedFixture {
  controller: NonNullable<HostedController>
  onJoining: Mock<JoinListener>
}

interface HostedAlertsFixture extends HostedFixture {
  controller: NonNullable<HostedController>
  alerts: HTMLButtonElement | undefined
}

interface PresenceLabels {
  connected: string
  computers: string
  hostOnly: string
  unavailable: string
  forget: string
  removed: string
}

export const presenceLabels: Record<'fr' | 'en', PresenceLabels>

export class QuietImage {
  decode(): Promise<never>
}

export function jsonResponse<Payload>(
  payload: Payload,
  status?: number,
): MockJsonResponse<Payload>

export function installDomStubs(): void

export function createMockRuntime(
  onJoin?: (listeners: HostedListeners, runtime: MockHostedRuntime) => void,
): RuntimeFixture

export function dispatchEngineState(detail: object): void

export function mountHosted(
  options?: DefaultHostedFixtureOptions,
): DefaultHostedFixture

export function mountHosted(options: HostedFixtureOptions): HostedFixture

export function buttonByText(
  container: ParentNode,
  text: string,
): HTMLButtonElement | undefined

export function mountJoinWithAlerts(
  options: HostedFixtureOptions,
): Promise<HostedAlertsFixture>
