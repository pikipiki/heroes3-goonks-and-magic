import { expect, test } from 'vitest'

import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const TARGET = 'work/browser-tests/shell-fixture.mts'
const ARTWORK = 'work/browser-tests/loading-artwork-e2e.mts'
const REQUIRED =
  "import { required } from '../../src/browser/required-value.mts';"

test.each([
  ["screenCases.find(([name]) => name === 'setup')", 'setup screen'],
  ['data[index]', 'red'],
  ['data[index + 1]', 'green'],
  ['data[index + 2]', 'blue'],
])('preserves the original artwork read of %s', (read, channel) => {
  const source = 'const value = ' + read
  const guarded = 'required(' + read + ", '" + channel + "')"
  const proposal = REQUIRED + 'const value = ' + guarded
  const wrong = proposal.replace(channel + "'", "other'")

  expect(guardedMigrationDifference(source, proposal, ARTWORK)).toBeUndefined()
  expect(guardedMigrationDifference(source, proposal, TARGET)).toBeDefined()
  expect(guardedMigrationDifference(source, wrong, ARTWORK)).toBeDefined()
  expect(
    guardedMigrationDifference(
      'expect(' + read + ').toBe(0)',
      REQUIRED + 'expect(' + guarded + ').toBe(0)',
      ARTWORK,
    ),
  ).toBeDefined()
})

const LOBBY = 'work/browser-tests/lobby-choice-proof-fixture.mts'
const REPLY = "required(replies.shift(), 'pending lobby reply')"

test('guards only the pending lobby reply without changing the state sent', () => {
  const source = 'replies.shift()(state)'
  const proposal = REQUIRED + REPLY + '(state)'

  expect(guardedMigrationDifference(source, proposal, LOBBY)).toBeUndefined()
  expect(guardedMigrationDifference(source, proposal, ARTWORK)).toBeDefined()
  expect(guardedMigrationDifference(source, proposal, TARGET)).toBeDefined()
  expect(
    guardedMigrationDifference(
      source,
      proposal.replace('state', 'null'),
      LOBBY,
    ),
  ).toBeDefined()
  expect(
    guardedMigrationDifference(source, proposal.replace('shift', 'pop'), LOBBY),
  ).toBeDefined()
  expect(
    guardedMigrationDifference(
      source,
      proposal.replace('pending lobby reply', 'other'),
      LOBBY,
    ),
  ).toBeDefined()
  expect(
    guardedMigrationDifference(
      'expect(replies.shift()(state)).toBe(true)',
      REQUIRED + 'expect(' + REPLY + '(state)).toBe(true)',
      LOBBY,
    ),
  ).toBeDefined()
})

test('checks only the viewport height used for the lobby scroll', () => {
  const target = 'work/browser-tests/lobby-choice-proof-scenarios.mts'
  const source = 'page.mouse.wheel(0, page.viewportSize().height)'
  const read = "required(page.viewportSize(), 'lobby viewport')"
  const proposal = REQUIRED + 'page.mouse.wheel(0, ' + read + '.height)'

  expect(guardedMigrationDifference(source, proposal, target)).toBeUndefined()
  expect(guardedMigrationDifference(source, proposal, LOBBY)).toBeDefined()
  expect(
    guardedMigrationDifference(
      source,
      proposal.replace('height', 'width'),
      target,
    ),
  ).toBeDefined()
  expect(
    guardedMigrationDifference(
      source,
      proposal.replace('wheel(0', 'wheel(1'),
      target,
    ),
  ).toBeDefined()
  expect(
    guardedMigrationDifference(
      'const size=page.viewportSize()',
      REQUIRED + 'const size=' + read,
      target,
    ),
  ).toBeDefined()
})
