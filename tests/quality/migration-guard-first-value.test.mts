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
