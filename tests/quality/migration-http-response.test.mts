import { readFileSync } from 'node:fs'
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

const DOWNLOAD = 'work/browser-tests/initial-download-fixture.mts'
const DOWNLOAD_SOURCE = readFileSync(
  new URL('./fixtures/download-ba255040.txt', import.meta.url),
  'utf8',
)

test('keeps the original download paths and checks the exact source', () => {
  const candidate = httpResponseLayout(
    DOWNLOAD_SOURCE,
    DOWNLOAD,
    'let filename',
  )

  expect(candidate).not.toBe(DOWNLOAD_SOURCE)
  expect(
    guardedMigrationDifference(DOWNLOAD_SOURCE, candidate, DOWNLOAD),
  ).toBeUndefined()
  expect(
    guardedMigrationDifference(DOWNLOAD_SOURCE + ' ', candidate, DOWNLOAD),
  ).toBeDefined()
  expect(
    guardedMigrationDifference(DOWNLOAD_SOURCE, candidate, TARGET),
  ).toBeDefined()
  expect(httpResponseLayout(DOWNLOAD_SOURCE, DOWNLOAD, DOWNLOAD_SOURCE)).toBe(
    DOWNLOAD_SOURCE,
  )
})

test.each([
  ['opfs-worker.js', 'worker.js'],
  ['request.url===undefined', 'request.method===undefined'],
  ['new URL(request.url', 'new URL(request.method'],
  ['current===null', 'current!==null'],
  ['boundAddress.port', 'boundAddress.address'],
  ['current = null', 'current = undefined'],
  ['data[1].bytes', 'data[0].bytes'],
  [
    'let filename;',
    "if(pathname===undefined){throw new Error('unexpected')}let filename;",
  ],
  ['dosvcmi.png', 'icon.png'],
  ['decodeURIComponent(pathname)', 'pathname'],
  ['response.writeHead(503', 'response.writeHead(504'],
  ['interrupted, 3', 'interrupted, 4'],
])('rejects a changed download operation at %s', (operation, replacement) => {
  const candidate = httpResponseLayout(
    DOWNLOAD_SOURCE,
    DOWNLOAD,
    'let filename',
  )
  const altered = candidate.replace(operation, replacement)

  expect(altered).not.toBe(candidate)
  expect(
    guardedMigrationDifference(DOWNLOAD_SOURCE, altered, DOWNLOAD),
  ).toBeDefined()
})
