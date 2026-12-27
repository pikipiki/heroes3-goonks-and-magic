import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { HeroArtifactSetBonuses } from './HeroArtifactSetBonuses'

import type { HeroArtifactSetBonusesProps } from './HeroArtifactSetBonuses.types'

const TEST_CASES: readonly {
  readonly props: HeroArtifactSetBonusesProps
  readonly expectedHeadingNames: readonly string[]
  readonly expectedTexts: readonly string[]
  readonly expectedListCount: number
}[] = [
  {
    props: {
      currentTitle: 'Current bonuses',
      emptyLabel: 'No current bonus',
      current: [{ key: 'current-two-pieces', label: 'Two pieces' }],
      next: {
        title: 'Next bonuses',
        effects: [{ key: 'next-four-pieces', label: 'Four pieces' }],
      },
    },
    expectedHeadingNames: ['Current bonuses', 'Next bonuses'],
    expectedTexts: ['Two pieces', 'Four pieces'],
    expectedListCount: 2,
  },
  {
    props: {
      currentTitle: 'Current bonuses',
      emptyLabel: 'No current bonus',
      current: [],
    },
    expectedHeadingNames: ['Current bonuses'],
    expectedTexts: ['No current bonus'],
    expectedListCount: 0,
  },
]

it.each(TEST_CASES)('renders artifact set bonuses', (testCase): void => {
  const { props, expectedHeadingNames, expectedTexts, expectedListCount } =
    testCase

  render(<HeroArtifactSetBonuses {...props} />)

  expect(screen.getAllByRole('heading', { level: 4 })).toHaveLength(
    expectedHeadingNames.length,
  )

  for (const headingName of expectedHeadingNames) {
    expect(
      screen.getByRole('heading', { level: 4, name: headingName }),
    ).toBeInTheDocument()
  }

  expect(screen.queryAllByRole('list')).toHaveLength(expectedListCount)

  for (const expectedText of expectedTexts) {
    expect(screen.getByText(expectedText)).toBeInTheDocument()
  }
})
