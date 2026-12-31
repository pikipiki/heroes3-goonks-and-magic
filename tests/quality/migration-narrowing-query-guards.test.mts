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

test('recognizes a Vitest mock guard alongside a timer callback property', () => {
  const source = `
    import { vi } from 'vitest'
    userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    scene.setPointerCapture.mock.lastCall
  `
  const candidate = source.replace(
    '    scene.setPointerCapture.mock.lastCall',
    `    if (!vi.isMockFunction(scene.setPointerCapture)) {
      throw new Error('Missing fixture pointer capture mock')
    }
    scene.setPointerCapture.mock.lastCall`,
  )
  const sourceEscapingVitest = source.replace('vi.advanceTimersByTime', 'vi')
  const candidateEscapingVitest = candidate.replace(
    'vi.advanceTimersByTime',
    'vi',
  )

  expect(guardedMigrationDifference(source, candidate)).toBeUndefined()
  expect(
    guardedMigrationDifference(sourceEscapingVitest, candidateEscapingVitest),
  ).toBeDefined()
})

test('allows an absent exchange panel only when every query checks its scope', () => {
  const target = 'tests/quality/hero-exchange-player-fixtures.mts'
  const source = `
    import { within } from 'storybook/test'
    const area = within(menu.panel)
    const lookup = () => area.queryByRole('menu')
  `
  const guarded = `
    import { required } from '../../src/browser/required-value.mts'
    import { within } from 'storybook/test'
    const area = menu.panel === null ? null : within(menu.panel)
    const lookup = () => required(area, 'exchange panel').queryByRole('menu')
  `
  const changedScope = guarded.replace(
    'within(menu.panel)',
    'within(menu.root)',
  )
  const unchecked = guarded.replace("required(area, 'exchange panel')", 'area')
  const changedQuery = guarded.replace("'menu'", "'button'")
  const inverted = guarded.replace('===', '!==')

  expect(guardedMigrationDifference(source, guarded, target)).toBeUndefined()
  expect(guardedMigrationDifference(source, guarded)).toBeDefined()
  expect(guardedMigrationDifference(source, changedScope, target)).toBeDefined()
  expect(guardedMigrationDifference(source, unchecked, target)).toBeDefined()
  expect(guardedMigrationDifference(source, changedQuery, target)).toBeDefined()
  expect(guardedMigrationDifference(source, inverted, target)).toBeDefined()
})
