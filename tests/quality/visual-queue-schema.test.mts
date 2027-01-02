import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test, vi } from 'vitest'

import {
  storedQueue,
  inspectionQueue,
  readDependencies,
  readCaptureRecord,
} from './visual/queue-schema.mts'
import { lockRun, queuePath, readQueue } from './visual/queue-store.mts'

test('keeps command parameters, context and history on the original queue', () => {
  const history = [{ status: 'failed', classification: 'assertion' }]
  const command = [process.execPath, 'check.mts']
  const pending = { id: 'check', status: 'pending', history, command }
  const queue = { jobs: [pending], context: { mode: 'short' } }

  expect(storedQueue(queue)).toBe(queue)
  expect(storedQueue(queue).jobs[0]).toBe(pending)
})

test.each([
  null,
  {},
  { jobs: [null] },
  { jobs: [{ id: 'check', status: 'pending', history: [{}] }] },
  { jobs: [{ id: 'check', status: 'pending', history: [], needs: [1] }] },
])('refuses incomplete state before scheduling %j', (value) => {
  const directory = mkdtempSync(join(tmpdir(), 'queue-validation-'))

  try {
    writeFileSync(queuePath(directory), JSON.stringify(value))

    expect(() => readQueue(directory)).toThrow('Invalid visual queue')
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})

test('reclaims a stale lock when the process probe throws a string', () => {
  const directory = mkdtempSync(join(tmpdir(), 'queue-validation-'))
  const reason = 'missing process'
  const probe = vi.spyOn(process, 'kill').mockImplementation(() => {
    throw reason
  })

  try {
    writeFileSync(join(directory, 'run.lock'), String(process.pid + 1))

    const release = lockRun(directory)

    expect(probe).toHaveBeenCalledExactlyOnceWith(process.pid + 1, 0)

    release()
  } finally {
    probe.mockRestore()
    rmSync(directory, { recursive: true, force: true })
  }
})

test('rejects malformed dependencies and job inspection metadata', () => {
  const directory = mkdtempSync(join(tmpdir(), 'visual-record-'))
  const file = join(directory, 'deps.json')
  const status = 'failed'
  const history = [{ status, seconds: 'invalid' }]
  const queue = { jobs: [{ id: 'sample', status, history }] }

  try {
    writeFileSync(file, JSON.stringify({ files: [1], tokens: [] }))

    expect(() => readDependencies(file)).toThrow(
      'Invalid visual dependency map',
    )
    expect(() => readCaptureRecord(file)).toThrow()
    expect(() => inspectionQueue(storedQueue(queue))).toThrow()
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})
