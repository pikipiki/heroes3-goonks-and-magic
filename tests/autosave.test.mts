import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createAutosave } from '../web/autosave.mjs'
import type { AutosaveStatus } from '../src/browser/autosave.mts'
test('Autosave waits for an allowed engine state, prevents overlapping writes, and confirms persistence only', () => {
  let time = 0
  const requests: number[] = [],
    events: AutosaveStatus[] = [],
    s = createAutosave({
      request: (id) => requests.push(id),
      clock: () => time,
      onStatus: (e) => events.push(e),
    })
  s.tick()
  assert.deepEqual(requests, [])
  s.update({ autosaveAllowed: true })
  s.tick()
  assert.deepEqual(requests, [1])
  time = 10000
  s.tick()
  assert.equal(requests.length, 1)
  s.accepted({ id: 1, accepted: true })
  const acceptedStatus = events.at(-1)
  if (acceptedStatus === undefined) {
    throw new Error('Missing autosave status')
  }
  assert.equal(acceptedStatus.lastSaved, null)
  s.persisted({ path: '/Saves/other.vsgm1', ok: true })
  const otherFileStatus = events.at(-1)
  if (otherFileStatus === undefined) {
    throw new Error('Missing autosave status')
  }
  assert.equal(otherFileStatus.lastSaved, null)
  s.persisted({ path: '/Saves/Goonk-auto.vsgm1', ok: true })
  const savedStatus = events.at(-1)
  if (savedStatus === undefined) {
    throw new Error('Missing autosave status')
  }
  assert.equal(savedStatus.lastSaved, 10000)
  s.tick()
  assert.deepEqual(requests, [1, 2])
  s.accepted({ id: 2, accepted: false })
  s.tick()
  assert.deepEqual(requests, [1, 2, 3])
  s.persisted({
    path: '/Saves/Goonk-auto.vsgm1',
    ok: false,
    error: 'disk full',
  })
  const errorStatus = events.at(-1)
  if (errorStatus === undefined) {
    throw new Error('Missing autosave status')
  }
  assert.equal(errorStatus.phase, 'error')
  const retainedStatus = events.at(-1)
  if (retainedStatus === undefined) {
    throw new Error('Missing autosave status')
  }
  assert.equal(retainedStatus.lastSaved, 10000)
})
test('Combat defers periodic writes and checkpoints immediately on returning to the map', async () => {
  const requests: number[] = [],
    events: AutosaveStatus[] = [],
    s = createAutosave({
      request: (id) => requests.push(id),
      clock: () => 1000,
      onStatus: (e) => events.push(e),
    })
  s.update({ mode: 'map', autosaveAllowed: true })
  await Promise.resolve()
  assert.equal(requests.length, 1)
  s.persisted({ path: '/Saves/Goonk-auto.vsgm1', ok: true })
  s.update({ mode: 'battle', autosaveAllowed: false })
  s.tick()
  assert.equal(requests.length, 1)
  const deferredStatus = events.at(-1)
  if (deferredStatus === undefined) {
    throw new Error('Missing autosave status')
  }
  assert.equal(deferredStatus.deferred, true)
  s.update({ mode: 'map', autosaveAllowed: true })
  await Promise.resolve()
  assert.equal(requests.length, 2)
  s.update({ mode: 'map', autosaveAllowed: true })
  await Promise.resolve()
  assert.equal(requests.length, 2)
})

test('The online checkpoint waits for its own save to be persisted', () => {
  const controller = createAutosave({
    request: () => {},
    clock: () => 1000,
    onStatus: (value) => {
      status = value
    },
  })
  let status: AutosaveStatus | undefined
  controller.update({ autosaveAllowed: true, onlineGame: true })
  controller.tick()
  controller.persisted({ path: '/Saves/Goonk-auto.vsgm1', ok: true })
  if (status === undefined) {
    throw new Error('Missing checkpoint status')
  }
  assert.equal(status.phase, 'saving')
  controller.persisted({ path: '/Saves/Goonk-online-auto.vsgm1', ok: true })
  assert.equal(status.phase, 'saved')
})

test('An owned source dialog can checkpoint before the player turn starts', async () => {
  const requests: number[] = [],
    controller = createAutosave({ request: (id) => requests.push(id) })
  controller.update({
    mode: 'dialog',
    dialogKind: 'source-campaign',
    turn: false,
    autosaveAllowed: true,
    heroMoving: false,
  })
  await Promise.resolve()
  assert.deepEqual(requests, [1])
  controller.update({
    mode: 'dialog',
    dialogKind: 'source-campaign',
    turn: false,
    autosaveAllowed: true,
  })
  controller.tick()
  assert.deepEqual(
    requests,
    [1],
    'The pending checkpoint still prevents overlapping writes',
  )
})
