import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { CreatureAdviceContent } from './CreatureAdviceContent'
import type { CreatureAdvice } from '../../../browser/creature-advice-dialog.types.mjs'

const UNIT = { name: 'Archer <élite>', count: 8 }
const TARGET = { name: 'Gardien', count: 2 }
const ADVICE: CreatureAdvice = {
  verdict: 'recommended',
  action: 'merge',
  headline: 'Cette troupe renforce votre défense.',
  why: 'Le groupe résiste plus longtemps.',
  targetUnit: TARGET,
  comparison: [
    {
      key: 'damage',
      label: 'Dégâts',
      candidateDisplay: '35',
      targetDisplay: '20',
      diff: 'better',
      highlight: true,
    },
    {
      key: 'speed',
      label: 'Vitesse',
      candidateDisplay: '6',
      targetDisplay: '6',
      diff: 'equal',
    },
  ],
  teamNotes: [
    { kind: 'good', text: 'Bon moral' },
    { kind: 'warn', text: 'Alliés incompatibles' },
    { kind: 'neutral', text: 'Moral inchangé' },
  ],
}

it('compares stacks in French and exposes the two dialog controls', async () => {
  const player = userEvent.setup()
  const onClose = vi.fn()
  const onSelect = vi.fn()

  render(
    <CreatureAdviceContent
      unit={UNIT}
      advice={ADVICE}
      language="fr"
      selectionLabel="Recruter"
      onClose={onClose}
      onSelect={onSelect}
    />,
  )

  const title = screen.getByRole('heading', {
    level: 1,
    name: 'Archer <élite> × 8',
  })
  const closeButton = screen.getByRole('button', { name: 'Fermer' })
  const selectButton = screen.getByRole('button', { name: 'Recruter' })
  const table = screen.getByRole('table')
  const damageRow = within(table).getByRole('row', { name: 'Dégâts 35 20' })

  expect(title).toHaveAttribute('id', 'exchange-advice-title')
  expect(closeButton).toHaveFocus()
  expect(closeButton).toHaveAttribute('data-advice-close')
  expect(selectButton).toHaveAttribute('data-advice-select')
  expect(
    within(table).getByRole('columnheader', { name: 'Critère' }),
  ).toBeVisible()
  expect(
    within(table).getByRole('columnheader', { name: /Nouvelle/ }),
  ).toBeVisible()
  expect(
    within(table).getByRole('columnheader', { name: /Votre pile/ }),
  ).toBeVisible()
  expect(damageRow).toHaveClass('exchange-advice-table__row--score')
  expect(
    within(damageRow).getByRole('rowheader', { name: 'Dégâts' }),
  ).toBeVisible()
  expect(within(damageRow).getByRole('cell', { name: '35' })).toHaveClass(
    'exchange-advice-table__val--better',
  )
  expect(within(damageRow).getByRole('cell', { name: '20' })).toBeVisible()
  expect(screen.getByText('✓ Conseillé')).toBeVisible()
  expect(screen.getByText(ADVICE.headline)).toBeVisible()
  expect(screen.getByText('Le groupe résiste plus longtemps.')).toBeVisible()
  expect(
    screen.getByRole('heading', { name: 'Compatibilité équipe' }),
  ).toBeVisible()
  expect(screen.getAllByRole('listitem')).toHaveLength(3)
  expect(screen.getByText('Alliés incompatibles')).toBeVisible()
  expect(screen.getByText(/^Dégâts moyens sur trois tours/)).toBeVisible()

  await player.click(selectButton)
  await player.click(closeButton)

  expect(onSelect).toHaveBeenCalledOnce()
  expect(onClose).toHaveBeenCalledOnce()
})

it('shows a single incoming stack and omits unused advice in English', () => {
  render(
    <CreatureAdviceContent
      unit={{ name: null, count: 'several' }}
      advice={{
        verdict: 'neutral',
        headline: 'This unit fits in an empty slot.',
        comparison: [
          {
            key: 'health',
            label: 'Health',
            candidateDisplay: '12',
            targetDisplay: '—',
            diff: 'equal',
          },
        ],
        teamNotes: [],
      }}
      language="en"
    />,
  )

  expect(
    screen.getByRole('heading', { level: 1, name: '× several' }),
  ).toBeVisible()
  expect(screen.getByRole('button', { name: 'Close' })).toBeVisible()
  expect(screen.getAllByRole('button')).toHaveLength(1)
  expect(screen.getAllByRole('columnheader')).toHaveLength(2)
  expect(screen.getByRole('columnheader', { name: 'Stat' })).toBeVisible()
  expect(screen.getByRole('columnheader', { name: /Incoming/ })).toBeVisible()
  expect(screen.getByRole('rowheader', { name: 'Health' })).toBeVisible()
  expect(screen.getAllByRole('cell')).toHaveLength(1)
  expect(screen.getByText('≈ Mixed')).toBeVisible()
  expect(screen.getByText(/^Average damage over three turns/)).toBeVisible()
  expect(screen.queryByRole('list')).not.toBeInTheDocument()
})

it.each([
  { action: 'add', label: /Your weakest/ },
  { action: 'replace', label: /Replace/ },
])(
  'labels the existing stack for $action and keeps an unfavorable verdict',
  ({ action, label }) => {
    render(
      <CreatureAdviceContent
        unit={UNIT}
        advice={{
          verdict: 'not-recommended',
          action,
          headline: 'Keep your current army.',
          targetUnit: TARGET,
        }}
        language="en"
      />,
    )

    expect(screen.getByRole('columnheader', { name: label })).toBeVisible()
    expect(screen.getByText('✕ Not recommended')).toBeVisible()
  },
)
