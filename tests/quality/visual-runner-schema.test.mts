import { expect, test } from 'vitest'

import { storedQueue } from './visual/queue-schema.mts'
import {
  completedAttempt,
  comparisonReport,
  failureStack,
  runnerQueue,
} from './visual/runner-schema.mts'

const CONTEXT = {
  root: 'tree',
  matrixRunner: 'fixture.mts',
  baselineDir: 'base',
}
const TASK = { id: 'check', status: 'pending', history: [] }

test('keeps an empty run without a reference checkout or timeout', () => {
  const queue = storedQueue({ context: CONTEXT, jobs: [] })

  expect(runnerQueue(queue)).toBe(queue)
})

test('preserves command parameters, context and image data on resume', () => {
  const command = { ...TASK, kind: 'command', command: ['node', 'fixture.mts'] }
  const capture = {
    ...TASK,
    id: 'menu',
    kind: 'capture',
    source: 'candidate',
    suite: 'home',
    screens: ['menu'],
    format: 'phone',
    width: 320,
    language: 'fr',
    engine: 'chromium',
    images: ['menu.png'],
  }
  const queue = storedQueue({ context: CONTEXT, jobs: [command, capture] })
  const resumed = runnerQueue(queue)

  expect(resumed.jobs[0]).toBe(command)
  expect(resumed.jobs[1]).toBe(capture)
  expect(resumed.context).toBe(CONTEXT)
})

test.each([
  { kind: 'command', command: [] },
  { kind: 'command', command: ['node', 4] },
  { kind: 'capture', screens: ['menu'] },
  { kind: 'unknown' },
])('rejects invalid execution parameters %j', (fields) => {
  const jobs = [{ ...TASK, ...fields }]
  const queue = storedQueue({ context: CONTEXT, jobs })

  expect(() => runnerQueue(queue)).toThrow('Invalid visual run')
})

test('requires a completed status before writing history', () => {
  const entry = {
    attempt: 1,
    startedAt: 'start',
    endedAt: 'end',
    seconds: 1,
    exit: 0,
    signal: null,
  }

  expect(() => completedAttempt(entry)).toThrow('Missing attempt status')
  expect(completedAttempt({ ...entry, status: 'passed' }).status).toBe('passed')
})

test('accepts both comparison formats and an absent result list', () => {
  const results = [
    { file: 'same.png', changedPixels: 0 },
    { image: 'diff.png', changedPixels: 1 },
  ]

  expect(comparisonReport({ results })).toEqual({ results })
  expect(comparisonReport({})).toEqual({})
  expect(() => comparisonReport({ results: [{ changedPixels: 0 }] })).toThrow()
})

test('reads an existing stack and handles unstructured failure values', () => {
  expect(failureStack({ stack: 'failed' })).toBe('failed')
  expect(failureStack('not an error')).toBeUndefined()
  expect(failureStack({})).toBeUndefined()
  expect(failureStack(null)).toBeUndefined()
})
