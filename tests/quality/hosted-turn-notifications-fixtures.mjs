import { vi } from 'vitest'
import { mountHostedTurnNotifications } from '../../web/hosted-turn-notifications.mjs'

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
  decode() {
    return Promise.reject(new Error('offline'))
  }
}

export function jsonResponse(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(payload),
    text: () => Promise.resolve(JSON.stringify(payload)),
  }
}

const connectionLimits = new Set([30000, 90000])
let limits = []
let heldLimits

export function simulateClock() {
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

export function holdConnectionLimits() {
  heldLimits = []
  return heldLimits
}

const advanceTo = (time) =>
  vi.advanceTimersByTimeAsync(Math.max(0, time - performance.now()))

function takeLimit(end) {
  const [next] = limits.toSorted((one, two) => one.due - two.due)
  if (!next || next.due > end) return
  limits.splice(limits.indexOf(next), 1)
  return next
}

async function advanceUntil(end) {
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

export async function flushAsync(milliseconds = 50) {
  await advanceUntil(performance.now() + milliseconds)
  await Promise.resolve()
  await Promise.resolve()
}

export function installDomStubs() {
  vi.stubGlobal('Image', QuietImage)
  Element.prototype.scrollIntoView = vi.fn()
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function close() {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
}

export function createMockRuntime(onJoin) {
  const listeners = {}
  const websocket = {
    url: 'ws://default',
    subprotocol: 'binary',
    on(event, handler) {
      listeners[event] = handler
    },
  }
  const runtime = {
    websocket,
    _vcmiJoinHostedMatch: vi.fn(() => {
      onJoin?.(listeners, runtime)
    }),
  }
  return { runtime, listeners }
}

export function dispatchEngineState(detail) {
  window.goonkGameMenuState = { native: detail }
  window.dispatchEvent(new CustomEvent('goonk-state', { detail }))
}

export function mountHosted({
  endpoint = defaultEndpoint,
  poolEndpoint = defaultPool,
  key = publicKey,
  language = 'fr',
  onJoining = vi.fn(),
  requested = null,
} = {}) {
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

export function buttonByText(container, text) {
  return [...container.querySelectorAll('button')].find(
    (button) => button.textContent === text,
  )
}

export async function mountJoinWithAlerts({ language, ...options }) {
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
    buttonByText(
      view.container,
      french ? 'Rejoindre avec un code' : 'Join with a code',
    ),
  )
  return { ...view, alerts }
}

export const presenceLabels = {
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
