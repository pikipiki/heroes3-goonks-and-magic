import { expect, test } from 'vitest'
import { requireFixture } from '../../work/browser-tests/file-response-fixture.mts'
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
