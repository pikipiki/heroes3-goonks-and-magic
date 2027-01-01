import { expect, test } from 'vitest'

import { httpResponseLayout } from './migration-http-response.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const TARGET = 'work/browser-tests/local-site.mts'
const HTTP = "import { Agent, createServer, get } from 'node:http'"
const CHECKED =
  "import { Agent, createServer, get, IncomingMessage } from 'node:http'"
const EVENTS = "import { once } from 'node:events'"
const READ = "await once(outgoing, 'response')"
const VALIDATE =
  "if (!(source instanceof IncomingMessage)) { throw new Error('Missing HTTP response') }"
const BEFORE = [
  HTTP,
  EVENTS,
  'const [source] = ' + READ,
  'consume(source)',
].join('\n')
const AFTER = [
  CHECKED,
  EVENTS,
  'const received: unknown[] = ' + READ,
  'const [source] = received',
  VALIDATE,
  'consume(source)',
].join('\n')

test('allows only the guarded response of the local HTTP client', () => {
  expect(guardedMigrationDifference(BEFORE, AFTER, TARGET)).toBeUndefined()
  expect(guardedMigrationDifference(BEFORE, AFTER, 'other.mts')).toBeDefined()
  expect(httpResponseLayout(BEFORE, TARGET, BEFORE)).toBe(BEFORE)
  expect(httpResponseLayout(HTTP, TARGET, AFTER)).toBe(HTTP)
  expect(httpResponseLayout(READ, TARGET, AFTER)).toBe(READ)
})

test.each([
  AFTER.replace(VALIDATE, ''),
  AFTER.replace('node:http', './other.mjs'),
  AFTER.replace('instanceof IncomingMessage', 'instanceof Object'),
  AFTER.replace("'response'", "'error'"),
  AFTER.replace('outgoing', 'anotherRequest'),
  AFTER.replace('[source]', '[,source]'),
  AFTER.replace('consume(source)', 'consume(received)'),
  AFTER.replace('consume(source)', ''),
])('rejects a changed HTTP response in %s', (candidate) => {
  expect(guardedMigrationDifference(BEFORE, candidate, TARGET)).toBeDefined()
})
