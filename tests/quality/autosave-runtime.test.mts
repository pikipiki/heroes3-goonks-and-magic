import { it, expect, vi, afterEach } from 'vitest'
import { createAutosave, installAutosave } from '../../web/autosave.mjs'

import { required } from '../../src/browser/required-value.mts'
import type { AutosaveStatus } from '../../src/browser/autosave.mts'
import type {
  Listener,
  RecordedWindow,
  WindowDouble,
} from './autosave-runtime.types.mts'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function recordedWindow(): RecordedWindow {
  const winListeners = new Map<string, Listener>()
  const command = vi.fn()
  const dispatched: unknown[] = []
  const fakeWindow: WindowDouble = {
    Module: { _vcmiMobileCommand: command },
    addEventListener: (name: string, handler: Listener) =>
      winListeners.set(name, handler),
    dispatchEvent: (event: unknown) => dispatched.push(event),
  }

  return { fakeWindow, winListeners, command, dispatched }
}

it('coordinates battle deferral, timeouts, online filenames and persistence', async () => {
  let now = 1000
  const requests: number[] = []
  const statuses: AutosaveStatus[] = []
  const controller = createAutosave({
    request: (requestId) => requests.push(requestId),
    onStatus: (entry) => statuses.push(entry),
    clock: () => now,
  })

  controller.update({ mode: 'map', autosaveAllowed: true })
  await Promise.resolve()

  expect(requests).toEqual([1])

  const saving = required(statuses.at(-1), 'status')

  expect(saving.phase).toBe('saving')

  controller.tick()

  expect(requests).toEqual([1])

  controller.accepted({ id: 99, accepted: false })
  controller.accepted({ id: 1, accepted: true })
  controller.accepted({ id: 1, accepted: false })

  const waiting = required(statuses.at(-1), 'status')

  expect(waiting.phase).toBe('waiting')

  controller.update({ mode: 'map', autosaveAllowed: true, heroMoving: true })
  controller.tick()

  const moving = required(statuses.at(-1), 'status')

  expect(moving.phase).toBe('waiting')

  controller.update({ mode: 'map', autosaveAllowed: true, onlineGame: true })
  controller.tick()

  expect(requests).toEqual([1, 2])

  controller.persisted({ path: '/saves/other.vsgm1', ok: true })
  controller.persisted({ path: '/saves/GOONK-ONLINE-AUTO.VSGM1', ok: false })

  const failed = required(statuses.at(-1), 'status')

  expect(failed.error).toContain('Sauvegarde locale impossible')

  controller.tick()
  now += 70000
  controller.tick()

  expect(statuses.some((entry) => entry.error?.includes('précédente'))).toBe(
    true,
  )

  controller.persisted({
    path: '/saves/goonk-online-auto.vsgm1',
    ok: false,
    error: 'disk',
  })

  const disk = required(statuses.at(-1), 'status')

  expect(disk.error).toBe('disk')

  controller.update({ mode: 'battle', autosaveAllowed: false })

  const battle = required(statuses.at(-1), 'status')

  expect(battle.deferred).toBe(true)

  controller.update({ mode: 'map', autosaveAllowed: true })
  await Promise.resolve()
  controller.persisted({ path: '/saves/goonk-auto.vsgm1', ok: true })

  const saved = required(statuses.at(-1), 'status')

  expect(saved.phase).toBe('saved')

  const minimal = createAutosave({ request: () => {} })

  minimal.update({ mode: 'lobby', autosaveAllowed: false })
  minimal.update({ mode: 'map', autosaveAllowed: true })
  await Promise.resolve()
})

it('installs window, interval and visibility listeners', () => {
  vi.useFakeTimers()

  const docListeners = new Map<string, Listener>()
  const { fakeWindow, winListeners, command, dispatched } = recordedWindow()
  const fakeDocument = {
    hidden: false,
    addEventListener: (name: string, handler: Listener) =>
      docListeners.set(name, handler),
  }

  vi.stubGlobal('window', fakeWindow)
  vi.stubGlobal('document', fakeDocument)
  vi.stubGlobal(
    'CustomEvent',
    class {
      declare type: string
      declare detail: unknown
      constructor(type: string, options?: { detail?: unknown }) {
        this.type = type
        this.detail = options?.detail
      }
    },
  )

  const controller = installAutosave()

  expect(controller).toBeDefined()
  expect(() =>
    required(winListeners.get('goonk-state'), 'listener')({ detail: null }),
  ).not.toThrow()

  required(
    winListeners.get('goonk-state'),
    'listener',
  )({ detail: { mode: 'map', autosaveAllowed: true } })
  required(winListeners.get('goonk-save-now'), 'listener')()
  required(
    winListeners.get('goonk-autosave-accepted'),
    'listener',
  )({ detail: { id: 1, accepted: false } })
  required(
    winListeners.get('goonk-save-persisted'),
    'listener',
  )({ detail: { path: '/goonk-auto.vsgm1', ok: true } })
  vi.advanceTimersByTime(10000)
  fakeDocument.hidden = true
  vi.advanceTimersByTime(10000)
  required(docListeners.get('visibilitychange'), 'listener')()
  fakeDocument.hidden = false
  required(docListeners.get('visibilitychange'), 'listener')()

  expect(command).toHaveBeenCalled()
  expect(dispatched.length).toBeGreaterThan(0)
})

it.each<[string, unknown]>([
  ['goonk-autosave-accepted', { id: '1', accepted: false }],
  ['goonk-autosave-accepted', { id: 1 }],
  ['goonk-save-persisted', null],
  ['goonk-save-persisted', { ok: true }],
  ['goonk-save-persisted', { path: '/goonk-auto.vsgm1' }],
  ['goonk-save-persisted', { path: '/goonk-auto.vsgm1', ok: false, error: 5 }],
  ['goonk-save-persisted', undefined],
])('keeps the running save after an unreadable %s answer', (type, detail) => {
  vi.useFakeTimers()

  const { fakeWindow, winListeners, command } = recordedWindow()

  vi.stubGlobal('window', fakeWindow)
  vi.stubGlobal('document', { addEventListener: () => {} })
  installAutosave()
  required(
    winListeners.get('goonk-state'),
    'listener',
  )({ detail: { mode: 'map', autosaveAllowed: true } })
  required(winListeners.get('goonk-save-now'), 'listener')()

  expect(command).toHaveBeenCalledOnce()

  required(winListeners.get(type), 'listener')({})
  required(winListeners.get(type), 'listener')({ detail })

  if (fakeWindow.goonkAutosaveStatus === undefined) {
    throw new Error('Missing status')
  }

  expect(fakeWindow.goonkAutosaveStatus.phase).toBe('saving')
})
