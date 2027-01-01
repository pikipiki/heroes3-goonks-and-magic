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
