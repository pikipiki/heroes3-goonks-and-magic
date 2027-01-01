import { expect, test } from 'vitest'

import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

test.each([
  ['{ origin: `http://localhost:${boundAddress.port}` }', true],
  ['{ [next()]: boundAddress.port }', false],
  ['{ ...defaults, origin: boundAddress.port }', false],
  ['{ previous: next(), origin: boundAddress.port }', false],
  ['`${next()}:${boundAddress.port}`', false],
])(
  'checks evaluation order before guarding the local port in %s',
  (expression, allowed) => {
    const prior = expression.replace(
      'boundAddress.port',
      'server.address().port',
    )
    const original = 'function url() { return ' + prior + ' }'
    const candidate = `function url() {
    const boundAddress = server.address()
    if (boundAddress === null || typeof boundAddress !== 'object') { throw new Error('No local port') }
    return ${expression}
  }`

    expect(guardedMigrationDifference(original, candidate) === undefined).toBe(
      allowed,
    )
  },
)

test.each([
  [
    'const port = (server.address().port)',
    'const port = (boundAddress.port)',
    true,
  ],
  [
    'const port = server.address().port, next = read()',
    'const port = boundAddress.port, next = read()',
    false,
  ],
  [
    'if (server.address().port) serve()',
    'if (boundAddress.port) serve()',
    false,
  ],
  [
    'const ports = [].concat(server.address().port)',
    'const ports = [].concat(boundAddress.port)',
    false,
  ],
  [
    'use(server.address().port, server.address().port)',
    'use(boundAddress.port, boundAddress.port)',
    false,
  ],
  ['({}).use(server.address().port)', '({}).use(boundAddress.port)', false],
])('checks adjacent server access in %s', (prior, next, allowed) => {
  const candidate = `const boundAddress = server.address()
 if (boundAddress === null) { throw new Error('No port') }
 ${next}`

  expect(guardedMigrationDifference(prior, candidate) === undefined).toBe(
    allowed,
  )
})

test.each([
  'mock(draw)',
  'fixture.isMockFunction(draw)',
  'vi.isMockFunction()',
])('rejects an untrusted mock guard using %s', (check) => {
  const candidate = `if (!${check}) { throw new Error('No mock') }
 draw.mockClear()`

  expect(
    guardedMigrationDifference('draw.mockClear()', candidate),
  ).toBeDefined()
})

test('rejects a new optional server call', () => {
  const candidate = `const boundAddress = server?.address()
 if (boundAddress === null) { throw new Error('No port') }
 const port = boundAddress.port`

  expect(
    guardedMigrationDifference('const port = server.address().port', candidate),
  ).toBeDefined()
})

test('preserves the outer conditional when guarding a port', () => {
  const candidate = `if (ready) if (port === undefined) { throw new Error('No port') }
 serve(port)`

  expect(guardedMigrationDifference('serve(port)', candidate)).toBeDefined()
})

test.each([
  ['JSON.parse', '', true],
  ['JSON.parse', 'const JSON = parser', false],
  ['JSON.stringify', '', false],
  ['JSON.parse?.', '', false],
  ['other.parse', '', false],
  ['Buffer.from', '', true],
  ['Buffer.from', 'const Buffer = decoder', false],
  ['Buffer.from', 'Buffer.from = decoder', false],
  ['Buffer.from', 'window.Buffer.from = decoder', false],
  ['Buffer.from?.', '', false],
  ['Buffer.alloc', '', false],
  ['other.from', '', false],
  ['Object.keys', '', true],
  ['Object.keys', 'Object.values(catalogue)', true],
  ['Object.keys', 'Object.hasOwn(catalogue, key)', true],
  ['Object.keys', 'Object.assign({}, ...sources)', true],
  ['Object.keys', 'Object.assign(Object, replacement)', false],
  ['Object.keys', 'Object.assign = override', false],
  ['Object.keys', 'Object.values(Object)', false],
  ['Object.assign', '', false],
  ['Object.hasOwn', '', false],
  ['Object.keys', 'const Object = library', false],
  ['Object.keys', 'Object.keys = enumerate', false],
  ['Object.keys?.', '', false],
  ['Object.values', '', false],
  ['other.keys', '', false],
])('checks first input for %s with binding %s', (method, binding, accepted) => {
  const header = `import { expect } from 'vitest'
    ${binding}
  `
  const source = `${header}
    expect(${method}(localStorage.getItem(key))).toEqual(saved)
  `
  const candidate = `${header}
    const storedText = localStorage.getItem(key)
    if (storedText === null) { throw new Error('Missing saved games') }
    expect(${method}(storedText)).toEqual(saved)
  `
  const matches = guardedMigrationDifference(source, candidate) === undefined

  expect(matches).toBe(accepted)
})

test('keeps parsed storage in the first assertion position', () => {
  const target =
    'tests/quality/hosted-turn-notifications-late-creation.dom.test.mts'
  const original = `
    import { expect } from 'vitest'
    expect(JSON.parse(localStorage.getItem(key))[0].matchId).toBe(matchId)
  `
  const proposed = `
    import { expect } from 'vitest'
    import { requireFixture } from './node-fixture.mts'
    const stored = localStorage.getItem(key)
    if (stored === null) { throw new Error('Missing games') }
    const games = requireFixture(JSON.parse(stored), 'hostedGames')
    expect(games[0].matchId).toBe(matchId)
  `
  const changed = proposed.replace('games[0]', 'games[1]')
  const reordered = proposed.replace('expect(games', 'consume(); expect(games')

  expect(guardedMigrationDifference(original, proposed, target)).toBeUndefined()
  expect(guardedMigrationDifference(original, changed, target)).toBeDefined()
  expect(guardedMigrationDifference(original, reordered, target)).toBeDefined()
})

test('keeps activation with a checked control as the first assertion input', () => {
  const target = 'tests/quality/hosted-turn-notifications-presence.dom.test.mts'
  const original = `
    import {expect} from 'vitest'
    expect(controller.activate(button())).toBe(true)
  `
  const proposed = `
    import {expect} from 'vitest'
    import {required} from '../../src/browser/required-value.mts'
    const activated = controller.activate(required(button(), 'saved games'))
    expect(activated).toBe(true)
  `
  const delayed = proposed.replace(
    'expect(activated)',
    'delay(); expect(activated)',
  )
  const repeated = proposed + '; controller.activate(button())'
  const changed = proposed.replace('button()', 'cancel()')
  const inverted = proposed.replace('true', 'false')

  expect(guardedMigrationDifference(original, proposed, target)).toBeUndefined()
  expect(guardedMigrationDifference(original, delayed, target)).toBeDefined()
  expect(guardedMigrationDifference(original, repeated, target)).toBeDefined()
  expect(guardedMigrationDifference(original, changed, target)).toBeDefined()
  expect(guardedMigrationDifference(original, inverted, target)).toBeDefined()
})

test.each([
  ['tests/quality/storybook-pixels.mts', '../../', true],
  ['work/browser-tests/static-server.mts', '../../', true],
  ['work/browser-tests/stable-capture.mts', '../../', true],
  ['work/browser-tests/static-server.mts', '../', false],
  ['work/browser-tests/unknown-server.mts', '../../', false],
  ['tests/quality/visual/pixel-tolerance.mts', '../../../', true],
  ['tests/quality/visual/pixel-tolerance.mts', '../../', false],
  ['tests/quality/storybook-pixels.mts', '../../../', false],
  ['tests/quality/visual/unknown.mts', '../../../', false],
])('checks the guard import for %s from %s', (target, prefix, allowed) => {
  const original = 'const red = image.data[offset]'
  const binding =
    "import { required } from '" + prefix + "src/browser/required-value.mts'"
  const guarded = binding + "\nconst red = required(image.data[offset], 'red')"
  const changed = guarded.replace('[offset]', '[offset + 1]')

  expect(
    guardedMigrationDifference(original, guarded, target) === undefined,
  ).toBe(allowed)
  expect(guardedMigrationDifference(original, changed, target)).toBeDefined()
})

const LISTENER_TEST = 'tests/quality/autosave-runtime.test.mts'
const VITEST_IMPORT = "import {expect} from 'vitest';"
const READ_LISTENER = "listeners.get('ready')"
const CHECK_LISTENER = "required(listeners.get('ready'), 'ready')"
const REQUIRED_IMPORT =
  "import {required} from '../../src/browser/required-value.mts';"
const LISTENER_CALL =
  "expect(() => listeners.get('ready')({detail:null})).not.toThrow()"

test('a missing listener still fails the original no-throw assertion', () => {
  const prior = VITEST_IMPORT + LISTENER_CALL
  const checked = REQUIRED_IMPORT + prior.replace(READ_LISTENER, CHECK_LISTENER)
  const changed = checked.replace('detail:null', 'detail:true')

  expect(
    guardedMigrationDifference(prior, checked, LISTENER_TEST),
  ).toBeUndefined()
  expect(
    guardedMigrationDifference(prior, changed, LISTENER_TEST),
  ).toBeDefined()
})

test.each([
  LISTENER_CALL.replace('({detail:null})', '?.({detail:null})'),
  LISTENER_CALL.replace(READ_LISTENER, 'listeners'),
  LISTENER_CALL.replace('.not', ''),
  LISTENER_CALL.replace('not.toThrow()', "not.toThrow('specific')"),
  LISTENER_CALL.replace('listeners.get', 'listeners.remove'),
  LISTENER_CALL.replace('listeners.get', 'listeners?.get'),
  LISTENER_CALL.replace('listeners.get', 'other.listeners.get'),
  LISTENER_CALL.replace("get('ready')", "get('ready', action)"),
  LISTENER_CALL.replace('({detail:null})', ''),
  'expect(() => {' + LISTENER_CALL + '}).toThrow()',
  "expect(() => listeners.get('ready').call(null)).not.toThrow()",
])('refuses to relocate or weaken the assertion in %s', (body) => {
  const prior = VITEST_IMPORT + body
  const checked =
    REQUIRED_IMPORT +
    prior.replace(
      /(?:other\.)?listeners(?:\??\.\w+\([^)]*\))?/u,
      "required($&, 'ready')",
    )

  expect(
    guardedMigrationDifference(prior, checked, LISTENER_TEST),
  ).toBeDefined()
})

const OBJECT_READ =
  "import assert from 'node:assert/strict';function verify(){assert.deepEqual(Object.keys(merge().artifacts),['first']);}"
const CHECKED_READ =
  "import {required} from '../src/browser/required-value.mts';import assert from 'node:assert/strict';function verify(){const mergedArtifacts=required(merge().artifacts,'artifacts');assert.deepEqual(Object.keys(mergedArtifacts),['first']);}"
const NODE_TARGET = 'tests/era-opening-summons.test.mts'

test.each([
  ['Object.entries(services)', true],
  ['Object.keys=other', false],
  ['Object.entries=other', false],
  ['consume(Object)', false],
  ['Object.replace(services)', false],
])(
  'checks Object bindings before moving an artifact read with %s',
  (operation, allowed) => {
    const original = OBJECT_READ + operation
    const candidate = CHECKED_READ + operation
    const difference = guardedMigrationDifference(
      original,
      candidate,
      NODE_TARGET,
    )

    expect(difference === undefined).toBe(allowed)
  },
)

test('refuses to move a read ahead of a dynamically selected method', () => {
  const original = OBJECT_READ.replace('assert.deepEqual', 'handlers[choose()]')
  const candidate = CHECKED_READ.replace(
    'assert.deepEqual',
    'handlers[choose()]',
  )

  expect(
    guardedMigrationDifference(original, candidate, NODE_TARGET),
  ).toBeDefined()
})
