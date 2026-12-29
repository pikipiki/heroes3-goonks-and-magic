import { runInNewContext } from 'node:vm'

import { expect, it, vi } from 'vitest'

import { bundlePagesWorker } from '../../scripts/build-pages-offline-worker.mts'
import { stampOfflineWorker } from '../../src/scripts/offline-worker-source.mts'

import type { Mock } from 'vitest'

const ORIGIN = 'https://example.test/goonk/'
const MATCH = 'b7bb6f06-82c8-4efb-8180-11355ead11e1'
const TITLE = 'Heroes Goonk'
const PAYLOAD = 'data'
const TURN_TAG = 'heroes-goonk-online-turn'
const TURN_STARTED = 'goonk.turn-started.v1'
const ENCOUNTER = 'goonk.encounter-waiting.v1'
const NOTIFICATION_WORKER = stampOfflineWorker(bundlePagesWorker(), {
  id: 'release',
  files: {},
  htmlVersions: {},
})

interface WorkerProbe {
  readonly send: (name: string, fields: object) => Promise<void>
  readonly notify: Mock
  readonly openWindow: Mock
}

function startWorker(windows: readonly object[] = []): WorkerProbe {
  const handlers = new Map<string, (event: object) => void>()
  const notify = vi.fn(async () => {})
  const openWindow = vi.fn(async () => {})

  async function matchAll(): Promise<readonly object[]> {
    return windows
  }

  function addEventListener(
    name: string,
    handler: (event: object) => void,
  ): void {
    handlers.set(name, handler)
  }

  const worker = {
    registration: {
      scope: ORIGIN,
      showNotification: notify,
    },
    clients: {
      matchAll,
      openWindow,
    },
    addEventListener,
  }

  runInNewContext(NOTIFICATION_WORKER, { self: worker, URL })

  async function send(name: string, fields: object): Promise<void> {
    const handler = handlers.get(name)

    if (!handler) {
      throw new Error('Missing notification handler ' + name)
    }

    let pending: Promise<void> | undefined

    function waitUntil(result: Promise<void>): void {
      pending = result
    }

    handler({ ...fields, waitUntil })
    await pending
  }

  return { send, notify, openWindow }
}

function payload(type: string, language: string, matchId: unknown): object {
  function json(): object {
    return { type, language, matchId }
  }

  return { [PAYLOAD]: { json } }
}

it.each([
  [TURN_STARTED, 'fr', 'C’est à toi de jouer.'],
  [TURN_STARTED, 'en', 'It’s your turn.'],
  [ENCOUNTER, 'fr', 'Une attaque attend ton retour.'],
  [ENCOUNTER, 'en', 'An attack is waiting for you to rejoin.'],
])(
  'preserves the offline worker push text for %s in %s',
  async (type, language, body) => {
    const worker = startWorker()

    await worker.send('push', payload(type, language, MATCH))

    expect(worker.notify).toHaveBeenCalledWith(TITLE, {
      body,
      icon: ORIGIN + 'dosvcmi.png',
      tag: TURN_TAG + ':' + MATCH,
      [PAYLOAD]: { match: MATCH },
    })
  },
)

it('rejects unknown notification payloads and treats invalid match identifiers as general turns', async () => {
  const worker = startWorker()

  function brokenJson(): never {
    throw new SyntaxError('invalid JSON')
  }

  await worker.send('push', { [PAYLOAD]: { json: brokenJson } })
  await worker.send('push', { [PAYLOAD]: null })
  await worker.send('push', payload('unrecognized', 'fr', MATCH))
  await worker.send('push', payload(TURN_STARTED, 'en', 'invalid match'))

  expect(worker.notify).toHaveBeenCalledExactlyOnceWith(TITLE, {
    body: 'It’s your turn.',
    icon: ORIGIN + 'dosvcmi.png',
    tag: TURN_TAG,
  })
})

it('focuses an open matching game and lets the browser open a missing game', async () => {
  const close = vi.fn()
  const focus = vi.fn(async () => {})
  const address = ORIGIN + 'game.html?match=' + MATCH
  const matching = startWorker([{ url: address, focus }])
  const missing = startWorker([
    { url: ORIGIN + 'game.html?match=other', focus },
  ])
  const active = {
    notification: {
      tag: TURN_TAG + ':' + MATCH,
      [PAYLOAD]: { match: MATCH },
      close,
    },
  }

  await matching.send('notificationclick', active)
  await missing.send('notificationclick', active)

  expect(focus).toHaveBeenCalledOnce()
  expect(matching.openWindow).not.toHaveBeenCalled()
  expect(missing.openWindow).toHaveBeenCalledExactlyOnceWith(address)
  expect(close).toHaveBeenCalledTimes(2)
})
