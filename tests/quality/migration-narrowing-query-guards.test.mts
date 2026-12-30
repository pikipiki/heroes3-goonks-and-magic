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
