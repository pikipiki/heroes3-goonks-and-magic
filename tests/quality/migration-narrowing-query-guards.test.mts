import { expect, test } from 'vitest'

import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

test.each([
  { origin: 'storybook/test', optional: false, accepted: true },
  { origin: './custom-queries.mjs', optional: false, accepted: false },
  { origin: 'storybook/test', optional: true, accepted: false },
])(
  'preserves guarded arguments in queries from $origin (optional: $optional)',
  ({ origin, optional, accepted }) => {
    const imports = `
      import { expect } from 'vitest'
      import { within } from '${origin}'
    `
    const call = optional ? 'within?.' : 'within'
    const source = `${imports}
      expect(${call}(panel()).getByText('Ready')).toBeTruthy()
    `
    const candidate = `${imports}
      const visiblePanel = panel()
      if (visiblePanel === null) { throw new Error('Missing fixture panel') }
      expect(${call}(visiblePanel).getByText('Ready')).toBeTruthy()
    `

    const matches = guardedMigrationDifference(source, candidate) === undefined

    expect(matches).toBe(accepted)
  },
)

test('keeps the query and indexing order when two guards are nested', () => {
  const source = `
    const queryButton = () => within(panel()).getAllByRole('button')[0]
  `
  const candidate = `
    import { required } from '../../src/browser/required-value.mts'
    const queryButton = () =>
      required(within(required(panel(), 'panel')).getAllByRole('button')[0], 'button')
  `
  const candidateWithDifferentIndex = candidate.replace('[0]', '[1]')
  const target = 'tests/quality/battle-player-fixtures.mts'

  expect(guardedMigrationDifference(source, candidate, target)).toBeUndefined()
  expect(
    guardedMigrationDifference(source, candidateWithDifferentIndex, target),
  ).toBeDefined()
})
