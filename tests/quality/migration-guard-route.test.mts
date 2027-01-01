import { requireFixture as requireCard } from '../../work/browser-tests/stat-card-fixture.mts'
import { expect, test } from 'vitest'
import { requireFixture } from '../../work/browser-tests/file-response-fixture.mts'
import { requireFixture as requireCommands } from './node-fixture.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const TARGET = 'work/browser-tests/resource-rows-compare.mts'
const IMPORT = "import {requireFixture} from './file-response-fixture.mts';"
const RESPONSE = `{
  contentType: mime[extname(url.pathname)],
  path: findBrowserModuleFile(source, url.pathname.slice(1)),
}`
const FILE = 'requireFixture(' + RESPONSE + ", 'file')"
const ORIGINAL = `async function serve() {
  try {
    return await route.fulfill(${RESPONSE})
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    return route.fulfill({ status: 404 })
  }
}`
const NARROW = `if (typeof error !== 'object') { throw error }
  if (error === null) { throw error }
  if (!('code' in error)) { throw error }
  if (error.code`
const PROPOSED =
  IMPORT + ORIGINAL.replace(RESPONSE, FILE).replace('if (error.code', NARROW)

test('keeps explicit MIME types and lets Playwright infer missing types', () => {
  const path = 'file.unknown'
  const known = { path, contentType: 'text/css' }
  const inferred = { path, contentType: undefined }

  expect(requireFixture(known, 'file')).toStrictEqual(known)
  expect(requireFixture(inferred, 'file')).toStrictEqual({ path })
})

test('permits a guarded file response with the original error handling', () => {
  expect(guardedMigrationDifference(ORIGINAL, PROPOSED, TARGET)).toBeUndefined()
  expect(
    guardedMigrationDifference(ORIGINAL, PROPOSED, 'tests/example.test.mts'),
  ).toBeDefined()
})

test.each([
  ['404', '200'],
  ["'ENOENT'", "'EPERM'"],
  ['throw error', 'return'],
  ['throw error', "throw new Error('other')"],
  ['mime[extname(url.pathname)]', "'text/plain'"],
  ['slice(1)', 'slice(2)'],
  ['file-response-fixture', 'other'],
  ["'file'", "'json'"],
])('rejects a change from %s to %s', (before, after) => {
  const edited = PROPOSED.replace(before, after)

  expect(guardedMigrationDifference(ORIGINAL, edited, TARGET)).toBeDefined()
})

test('keeps storage responses bound to the requested file and MIME type', () => {
  const target = 'work/browser-tests/storage-state-compare.mts'
  const otherPath = PROPOSED.replace('slice(1)', 'slice(2)')
  const otherType = PROPOSED.replace(
    'mime[extname(url.pathname)]',
    "'text/plain'",
  )

  expect(guardedMigrationDifference(ORIGINAL, PROPOSED, target)).toBeUndefined()
  expect(guardedMigrationDifference(ORIGINAL, otherPath, target)).toBeDefined()
  expect(guardedMigrationDifference(ORIGINAL, otherType, target)).toBeDefined()
})

const STORY_PATH = 'tests/quality/compare-storybook.mts'
const STORY_IMPORT =
  "import {requireFixture} from '../../work/browser-tests/file-response-fixture.mts';"
const STORY_REPLY = '{path: file, contentType: contentTypes[extname(file)]}'
const STORY_ORIGINAL = ORIGINAL.replace(RESPONSE, STORY_REPLY)
  .replace('return await route', 'await route')
  .replace('return route', 'await route')
const STORY_CHECK = `if (error === null || error === undefined) {
    throw new TypeError(\`Cannot read properties of \${error} (reading 'code')\`)
  }
  if (typeof error !== 'object' && typeof error !== 'function') { throw error }
  if (!('code' in error)) { throw error }
  if (error.code`
const STORY_PROPOSAL =
  STORY_IMPORT +
  STORY_ORIGINAL.replace(
    STORY_REPLY,
    'requireFixture(' + STORY_REPLY + ", 'file')",
  ).replace('if (error.code', STORY_CHECK)

test('allows the awaited Storybook file response only in its comparator', () => {
  expect(
    guardedMigrationDifference(STORY_ORIGINAL, STORY_PROPOSAL, STORY_PATH),
  ).toBeUndefined()
  expect(
    guardedMigrationDifference(STORY_ORIGINAL, STORY_PROPOSAL, TARGET),
  ).toBeDefined()
})

test.each([
  ['404', '200'],
  ["'ENOENT'", "'EPERM'"],
  ['path: file', 'path: other'],
  ['contentTypes[extname(file)]', "'text/css'"],
  ['await route.fulfill({ status', 'return route.fulfill({ status'],
  ['throw error', 'return'],
  ['TypeError', 'Error'],
  ['file-response-fixture', 'other'],
])('rejects Storybook route edits from %s to %s', (before, after) => {
  const proposal = STORY_PROPOSAL.replace(before, after)

  expect(
    guardedMigrationDifference(STORY_ORIGINAL, proposal, STORY_PATH),
  ).toBeDefined()
})

const PRESS_IMPORT = "import {requireFixture} from './node-fixture.mts';"
const TABLE = 'Object.fromEntries(names.map((name) => [name, record(name)]))'
const PRESS_OPTIONS = 'scene.options = { ...' + TABLE + ' }'
const MAP_TEST = 'tests/quality/map-presses.dom.test.mts'
const BATTLE_TEST = 'tests/quality/battle-presses.test.mts'

test.each([
  [MAP_TEST, 'mapPresses', BATTLE_TEST],
  [BATTLE_TEST, 'battlePresses', MAP_TEST],
])('keeps command recording intact in %s', (target, schema, unrelated) => {
  const validated = 'requireFixture(' + TABLE + ", '" + schema + "')"
  const proposal = PRESS_IMPORT + PRESS_OPTIONS.replace(TABLE, validated)
  const swapped = proposal.replace('record(name)', "record('notify')")
  const altered = proposal.replace('...requireFixture', 'other: requireFixture')

  expect(
    guardedMigrationDifference(PRESS_OPTIONS, proposal, target),
  ).toBeUndefined()
  expect(
    guardedMigrationDifference(PRESS_OPTIONS, proposal, unrelated),
  ).toBeDefined()
  expect(
    guardedMigrationDifference(PRESS_OPTIONS, swapped, target),
  ).toBeDefined()
  expect(
    guardedMigrationDifference(PRESS_OPTIONS, altered, target),
  ).toBeDefined()
})

test('validates map callbacks without wrapping or invoking them', () => {
  const calls: string[] = []

  function record(): void {
    calls.push('called')
  }

  const handlers = {
    send: record,
    notify: record,
    openSheet: record,
    closeSheet: record,
    forgetMove: record,
    resetView: record,
    showHeroArmy: record,
  }

  const checked = requireCommands(handlers, 'mapPresses')

  expect(checked).toBe(handlers)
  expect(checked.send).toBe(record)
  expect(calls).toEqual([])
  expect(() =>
    requireCommands({ ...handlers, send: null }, 'mapPresses'),
  ).toThrow()
  expect(() => requireCommands(handlers, 'battlePresses')).toThrow()
})

const CARD_TARGET = 'work/browser-tests/stat-cards-e2e.mts'
const CARD_IMPORT = "import { requireFixture } from './stat-card-fixture.mts';"
const CARD_READ = 'enlarge(caseState(screen))'
const CARD_PROPOSAL =
  CARD_IMPORT + "requireFixture(enlarge(caseState(screen)), 'stat card')"

test('validates the original stat card without replacing its recruit', () => {
  const recruitUnit = { count: 3, name: 'Pikeman' }
  const state = { mode: 'recruit', recruitUnit }

  expect(requireCard(state, 'stat card')).toBe(state)
  expect(requireCard(state, 'stat card').recruitUnit).toBe(recruitUnit)
  expect(() =>
    requireCard(
      { mode: 'recruit', recruitUnit: { count: 'three' } },
      'stat card',
    ),
  ).toThrow()
  expect(
    guardedMigrationDifference(CARD_READ, CARD_PROPOSAL, CARD_TARGET),
  ).toBeUndefined()
  expect(
    guardedMigrationDifference(
      CARD_READ,
      CARD_PROPOSAL.replace('stat card', 'file'),
      CARD_TARGET,
    ),
  ).toBeDefined()
  expect(
    guardedMigrationDifference(CARD_READ, CARD_PROPOSAL, TARGET),
  ).toBeDefined()
})
