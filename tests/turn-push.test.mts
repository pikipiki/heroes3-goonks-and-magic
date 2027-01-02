import { required } from '../src/browser/required-value.mts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { bundlePagesWorker } from '../scripts/build-pages-offline-worker.mts'
import { stampOfflineWorker } from '../src/scripts/offline-worker-source.mts'

import type { NodeFixtureJson } from './quality/node-fixture.types.mts'
import type {
  TurnOptions,
  TurnNotification,
  TurnEvent,
  WorkerListener,
} from './turn-push.test.types.mts'
declare const JSON: NodeFixtureJson
test('A turn push shows a notification without an open game and opens the correct hosting path', async () => {
  const scope = 'https://pikipiki.github.io/heroes3-goonks-and-magic/'
  const listeners = new Map<string, WorkerListener>()
  const notifications: TurnNotification[] = []
  const opened: string[] = []
  startTurnWorker(scope, listeners, notifications, opened)

  async function dispatch(type: string, event: TurnEvent): Promise<void> {
    const pending: Promise<unknown>[] = []
    required(
      listeners.get(type),
      'listener',
    )({ ...event, waitUntil: (task) => pending.push(task) })
    await Promise.all(pending)
  }

  for (const payload of ['invalid JSON', '{}', '{"type":"other"}']) {
    await dispatch('push', { data: { json: () => JSON.parse(payload) } })
  }
  assert.equal(notifications.length, 0)

  const payload = {
    type: 'goonk.turn-started.v1',
    language: 'fr',
    url: 'https://example.org/',
  }
  await dispatch('push', { data: { json: () => payload } })
  assert.deepEqual(notifications, [
    {
      title: 'Heroes Goonk',
      body: 'C’est à toi de jouer.',
      icon: scope + 'dosvcmi.png',
      tag: 'heroes-goonk-online-turn',
    },
  ])

  let closed = false
  await dispatch('notificationclick', {
    notification: {
      ...notifications[0],
      close() {
        closed = true
      },
    },
  })
  assert.equal(closed, true)
  assert.deepEqual(opened, [scope + 'game.html'])

  const matchId = '4b723f1c-987b-4213-b3bb-df22d36f21b1'
  await dispatch('push', { data: { json: () => ({ ...payload, matchId }) } })
  const turn = required(notifications[1], 'match notification')
  assert.equal(required(turn.data, 'match data').match, matchId)
  assert.equal(turn.tag, 'heroes-goonk-online-turn:' + matchId)
  await dispatch('notificationclick', {
    notification: { ...notifications[1], close() {} },
  })
  assert.deepEqual(opened, [
    scope + 'game.html',
    scope + 'game.html?match=' + matchId,
  ])

  await dispatch('push', {
    data: {
      json: () => ({ ...payload, matchId, type: 'goonk.encounter-waiting.v1' }),
    },
  })
  const attack = required(notifications[2], 'encounter notification')
  assert.equal(attack.body, 'Une attaque attend ton retour.')
  assert.equal(required(attack.data, 'match data').match, matchId)
})

function startTurnWorker(
  scope: string,
  listeners: Map<string, WorkerListener>,
  notifications: TurnNotification[],
  opened: string[],
): void {
  const worker = stampOfflineWorker(bundlePagesWorker(), {
    id: 'turn-push-fixture',
    files: {},
    htmlVersions: {},
  })
  runInNewContext(worker, {
    URL,
    self: {
      addEventListener: (name: string, listener: WorkerListener) =>
        listeners.set(name, listener),
      registration: {
        scope,
        async showNotification(title: string, options: TurnOptions) {
          notifications.push({ title, ...options })
        },
      },
      clients: {
        async matchAll() {
          return []
        },
        async openWindow(url: string) {
          opened.push(url)
        },
      },
    },
  })
}
