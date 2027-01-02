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

const CACHE_TARGET = 'tests/quality/asset-cache.test.mts'
const CACHE_SOURCE = readFileSync(
  new URL('./fixtures/asset-cache-93cd46b8.txt', import.meta.url),
  'utf8',
)
const CACHE_PORT = readFileSync(
  new URL('./asset-cache.test.mts', import.meta.url),
  'utf8',
)

test('checks the exact streamed cache fixture and its original path', () => {
  expect(
    guardedMigrationDifference(CACHE_SOURCE, CACHE_PORT, CACHE_TARGET),
  ).toBeUndefined()
  expect(
    guardedMigrationDifference(CACHE_SOURCE + ' ', CACHE_PORT, CACHE_TARGET),
  ).toBeDefined()
  expect(
    guardedMigrationDifference(CACHE_SOURCE, CACHE_PORT, TARGET),
  ).toBeDefined()
  expect(httpResponseLayout(CACHE_SOURCE, CACHE_TARGET, CACHE_SOURCE)).toBe(
    CACHE_SOURCE,
  )
})

test.each([
  ['toBe(100)', 'toBe(0)'],
  ['throw new Error', 'return new Error'],
  ['chunks[index++]', 'chunks[0]'],
  ['arrayBuffer: unexpectedBuffer', 'arrayBuffer: undefined'],
  ['status: 503', 'status: 200'],
  ['.rejects.toThrow(message)', '.rejects.toThrow()'],
  ['map.get(key)', 'map.get("other")'],
])('rejects cache changes to %s', (operation, replacement) => {
  const altered = CACHE_PORT.replace(operation, replacement)

  expect(altered).not.toBe(CACHE_PORT)
  expect(
    guardedMigrationDifference(CACHE_SOURCE, altered, CACHE_TARGET),
  ).toBeDefined()
})

const PACK_TARGET = 'tests/asset-packs.test.mts'
const PACK_SOURCE = readFileSync(
  new URL('./fixtures/asset-packs.test.txt', import.meta.url),
  'utf8',
)
const PACK_PORT = readFileSync(
  new URL('../asset-packs.test.mts', import.meta.url),
  'utf8',
)

test('checks the original asset pack and keeps its fallback path intact', () => {
  expect(
    guardedMigrationDifference(PACK_SOURCE, PACK_PORT, PACK_TARGET),
  ).toBeUndefined()
  expect(
    guardedMigrationDifference(PACK_SOURCE + ' ', PACK_PORT, PACK_TARGET),
  ).toBeDefined()
  expect(httpResponseLayout(PACK_SOURCE, PACK_TARGET, PACK_SOURCE)).toBe(
    PACK_SOURCE,
  )
})

test.each([
  ['contents.get(f.path)', 'contents.get(f.url)'],
  ['files[0]', 'files[1]'],
  ['events.at(-1)', 'events.at(0)'],
  ["['Mods/bad']", "['Mods/good']"],
  ['!isIndex(value)', 'isIndex(value)'],
  ['assert.deepEqual', 'assert.notDeepEqual'],
])('rejects a pack mutation at %s', (operation, replacement) => {
  const altered = PACK_PORT.replace(operation, replacement)

  expect(altered).not.toBe(PACK_PORT)
  expect(
    guardedMigrationDifference(PACK_SOURCE, altered, PACK_TARGET),
  ).toBeDefined()
})

test.each([
  ['asset-cache', 'options.headers.Range', 'options.headers.Other'],
  ['asset-cache', 'events.at(-1)', 'events.at(0)'],
  ['asset-cache', '!isIndex(value)', 'isIndex(value)'],
  ['asset-cache', 'assert.equal(peak, 8)', 'assert.equal(peak, 7)'],
  ['shared-asset-transports', 'files[0]', 'files[2]'],
  ['shared-asset-transports', 'chunks[0]', 'chunks[1]'],
  ['shared-asset-transports', 'packs.get(u)', 'packs.get("")'],
  ['shared-asset-transports', 'assert.notEqual', 'assert.equal'],
])('preserves %s at %s', (suite, operation, replacement) => {
  const filename = suite + '.test'
  const target = 'tests/' + filename + '.mts'
  const original = readFileSync(
    new URL('./fixtures/' + filename + '.txt', import.meta.url),
    'utf8',
  )
  const migrated = readFileSync(
    new URL('../' + filename + '.mts', import.meta.url),
    'utf8',
  )
  const altered = migrated.replace(operation, replacement)

  expect(altered).not.toBe(migrated)
  expect(guardedMigrationDifference(original, migrated, target)).toBeUndefined()
  expect(guardedMigrationDifference(original, altered, target)).toBeDefined()
  expect(
    guardedMigrationDifference(original + ' ', migrated, target),
  ).toBeDefined()
  expect(httpResponseLayout(original, target, original)).toBe(original)
})
