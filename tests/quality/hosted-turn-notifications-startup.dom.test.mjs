import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  buttonByText,
  createMockRuntime,
  defaultPool,
  flushAsync,
  installDomStubs,
  jsonResponse,
  mountHosted,
  shortCode,
  storageKey,
} from './hosted-turn-notifications-fixtures.mjs'

let mounted

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  sessionStorage.clear()
  installDomStubs()
})

afterEach(() => {
  mounted?.controller.dispose()
  mounted = undefined
  delete window.Module
  installScreenComponents().dispose()
  document.body.replaceChildren()
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function beginPendingJoin() {
  const requests = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url, options) => {
      const request = new URL(url)
      expect(request.origin).toBe(new URL(defaultPool).origin)
      const attempt = request.searchParams.get('attempt')
      const result = request.searchParams.get('result')
      requests.push({ attempt, result })
      if (options.method === 'POST') return jsonResponse({})
      return jsonResponse({ poolStatus: 'starting' })
    }),
  )
  const { runtime } = createMockRuntime()
  window.Module = runtime
  mounted = mountHosted({ language: 'fr' })
  const { controller, container } = mounted
  controller.activate(buttonByText(container, 'Rejoindre avec un code'))
  expect(container.querySelector('.hosted-match-loading')).toBeNull()
  const input = container.querySelector('[data-hosted-seat-code]')
  input.value = shortCode
  input.dispatchEvent(new Event('input'))
  const join = container.querySelector('[data-hosted-play]')
  controller.activate(join)
  return { container, controller, join, requests, runtime }
}

it('ends a French startup wait at the deadline without opening a native connection', async () => {
  const { container, join, requests, runtime } = beginPendingJoin()
  const loader = container.querySelector('.hosted-match-loading')
  await flushAsync(89000)
  expect(container.querySelector('.hosted-match-loading')).toBe(loader)
  expect(loader.textContent).toBe('Démarrage de la partie dédiée…')
  expect(join.disabled).toBe(true)
  expect(requests.length).toBeGreaterThan(1)
  expect(requests.every(({ result }) => result === null)).toBe(true)

  await flushAsync(2000)
  expect(container.textContent).toContain(
    'Le serveur met trop de temps à démarrer la partie.',
  )
  expect(container.querySelector('.hosted-match-loading')).toBeNull()
  expect(join.disabled).toBe(false)
  expect(new Set(requests.map(({ attempt }) => attempt)).size).toBe(1)
  expect(requests.at(-1).result).toBe('server-timeout')
  expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
  expect(localStorage.getItem(storageKey)).toBeNull()
})

it('stops readiness polling when the hosted screen closes', async () => {
  const { container, controller, requests, runtime } = beginPendingJoin()
  await flushAsync()
  expect(requests).toHaveLength(1)
  expect(controller.back()).toBe(true)
  controller.dispose()
  expect(container.querySelector('.hosted-match-loading')).toBeNull()
  container.remove()

  await flushAsync(5000)
  expect(requests.filter(({ result }) => result === null)).toHaveLength(1)
  expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
  expect(localStorage.getItem(storageKey)).toBeNull()
})
