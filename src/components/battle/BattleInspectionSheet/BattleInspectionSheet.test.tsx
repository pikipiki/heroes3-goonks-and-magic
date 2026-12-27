import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { BattleInspectionSheet } from './BattleInspectionSheet'

import type { BattleInspectionGroup } from './BattleInspectionSheet.types'

const READY_GROUPS: readonly BattleInspectionGroup[] = [
  {
    title: 'Forward party',
    entries: [
      {
        stackId: 7,
        name: 'Centaure',
        summary: 'Hors-la-loi',
        portrait: <span aria-hidden="true" />,
      },
    ],
  },
]

it('renders a populated inspection with headings and enabled buttons', () => {
  render(
    <BattleInspectionSheet
      helpText="Choose a stack to inspect."
      inspectLabel="Inspect"
      canInspect
      groups={READY_GROUPS}
    />,
  )

  expect(screen.getByText('Choose a stack to inspect.')).toBeInTheDocument()
  expect(
    screen.getByRole('heading', { name: 'Forward party', level: 3 }),
  ).toBeInTheDocument()
  expect(
    screen.getByRole('button', { name: /Centaure.*Inspect/ }),
  ).toBeEnabled()
})

it('keeps the group heading and disables inspection while waiting', () => {
  render(
    <BattleInspectionSheet
      helpText="Choose a stack to inspect."
      inspectLabel="Inspect"
      canInspect={false}
      groups={READY_GROUPS}
    />,
  )

  expect(
    screen.getByRole('heading', { name: 'Forward party', level: 3 }),
  ).toBeInTheDocument()
  expect(
    screen.getByRole('button', { name: /Centaure.*Inspect/ }),
  ).toBeDisabled()
})
