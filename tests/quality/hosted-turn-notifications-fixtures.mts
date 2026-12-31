import { vi } from 'vitest'
import { mountHostedTurnNotifications } from '../../web/hosted-turn-notifications.mjs'
import { flushAsync } from './simulated-clock-fixture.mts'
import { required } from '../../src/browser/required-value.mts'

import type { EngineSession } from '../../src/browser/hosted-connection.mts'
import type {
  HostedListeners,
  MockHostedRuntime,
  RuntimeFixture,
  MockJsonResponse,
  HostedFixtureOptions,
  DefaultHostedFixtureOptions,
  HostedFixture,
  DefaultHostedFixture,
  HostedAlertsFixture,
  PresenceLabels,
} from './hosted-turn-notifications-fixtures.types.mts'

declare const window: Pick<Window, 'dispatchEvent'> & {
  goonkGameMenuState: { native: EngineSession }
}

export {
  flushAsync,
  holdConnectionLimits,
  simulateClock,
} from './simulated-clock-fixture.mts'

export const matchId = '11111111-2222-3333-4444-555555555555'
export const secondMatchId = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'
export const shortCode = 'ABCD1234EFGH'
export const legacyCode = 'A'.repeat(43)
export const publicKey =
  'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U'
export const defaultEndpoint = 'https://relay.example/hosted/turn'
export const defaultPool = 'https://pool.example/hosted/turn'
export const storageKey = 'heroes-goonk.hosted-seat'

export class QuietImage {
  decode(): Promise<never> {
    return Promise.reject(new Error('offline'))
  }
}

export function jsonResponse<Payload>(
  payload: Payload,
  status = 200,
): MockJsonResponse<Payload> {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(payload),
    text: () => Promise.resolve(JSON.stringify(payload)),
  }
}

export function installDomStubs(): void {
  vi.stubGlobal('Image', QuietImage)
  Element.prototype.scrollIntoView = vi.fn()
  HTMLDialogElement.prototype.showModal = function showModal(): void {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function close(): void {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
}

export function createMockRuntime(
  onJoin?: (listeners: HostedListeners, runtime: MockHostedRuntime) => void,
): RuntimeFixture {
  const listeners: HostedListeners = {}
  const websocket = {
    url: 'ws://default',
    subprotocol: 'binary',
    on(event: string, handler: HostedListeners[string]): void {
      listeners[event] = handler
    },
  }
  const runtime: MockHostedRuntime = {
    websocket,
    _vcmiJoinHostedMatch: vi.fn(() => {
      onJoin?.(listeners, runtime)
    }),
  }
  return { runtime, listeners }
}

export function dispatchEngineState(
  detail: EngineSession & { readonly mode?: 'connecting' },
): void {
  window.goonkGameMenuState = { native: detail }
  window.dispatchEvent(new CustomEvent('goonk-state', { detail }))
}

export function mountHosted(
  options?: DefaultHostedFixtureOptions,
): DefaultHostedFixture
export function mountHosted(options: HostedFixtureOptions): HostedFixture
export function mountHosted({
  endpoint = defaultEndpoint,
  poolEndpoint = defaultPool,
  key = publicKey,
  language = 'fr',
  onJoining = vi.fn(),
  requested = null,
}: HostedFixtureOptions = {}): HostedFixture {
  const container = document.createElement('div')
  document.body.append(container)
  const controller = mountHostedTurnNotifications(
    container,
    { endpoint, poolEndpoint, publicKey: key },
    () => language,
    onJoining,
    requested,
  )
  return { container, controller, onJoining }
}

export function buttonByText(
  container: ParentNode,
  text: string,
): HTMLButtonElement | undefined {
  return [...container.querySelectorAll('button')].find(
    (button) => button.textContent === text,
  )
}

export async function mountJoinWithAlerts({
  language,
  ...options
}: DefaultHostedFixtureOptions): Promise<HostedAlertsFixture> {
  const requests = globalThis.fetch
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => jsonResponse({}, 404)),
  )
  localStorage.setItem(
    storageKey,
    JSON.stringify({ endpoint: defaultEndpoint, matchId, token: legacyCode }),
  )
  const view = mountHosted({ ...options, language, requested: matchId })
  await flushAsync()
  const french = language === 'fr'
  const alerts = buttonByText(
    view.container,
    french ? 'Alertes de tour' : 'Turn alerts',
  )
  localStorage.removeItem(storageKey)
  view.controller.back()
  view.controller.back()
  vi.stubGlobal('fetch', requests)
  view.controller.activate(
    required(
      buttonByText(
        view.container,
        french ? 'Rejoindre avec un code' : 'Join with a code',
      ),
      'join button',
    ),
  )
  return { ...view, alerts }
}

export const presenceLabels: Record<'fr' | 'en', PresenceLabels> = {
  fr: {
    connected: 'joueurs connectés',
    computers: '2 ordinateurs',
    hostOnly: 'Seul le créateur peut supprimer',
    unavailable: 'Présence non vérifiée',
    forget: 'Retirer de cet appareil',
    removed: 'Code effacé sur cet appareil.',
  },
  en: {
    connected: 'players connected',
    computers: '2 AI',
    hostOnly: 'Only the creator can delete this game from the server.',
    unavailable: 'Presence unverified',
    forget: 'Remove from this device',
    removed: 'Saved code removed from this device.',
  },
}
