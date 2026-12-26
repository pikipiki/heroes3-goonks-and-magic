import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { CommanderTreeToolbar } from './CommanderTreeToolbar'
import { CommanderTreeView } from './CommanderTreeView'

import type {
  CommanderTreeAbilityView,
  CommanderTreeViewProps,
} from './CommanderTreeView.types'

const ATTACK = { skillId: 0, artworkUrl: '/attack.png' }
const RANK = { value: 4, maximum: 5, label: 'Attack : 4/5' }
const STRIKE: CommanderTreeAbilityView = {
  abilityId: 10,
  title: 'Strike',
  effect: 'Deals extra damage.',
  state: 'ready',
  status: 'Available',
  prerequisites: [
    { skillId: 0, name: 'Attack', met: true, icon: ATTACK, rank: RANK },
  ],
  choice: { choiceId: 10, label: 'Choose this ability', selected: false },
}
const SHIELD: CommanderTreeAbilityView = {
  abilityId: 11,
  title: 'Shield',
  effect: 'Reduces damage.',
  state: 'locked',
  status: 'Locked',
  prerequisites: [],
  choice: undefined,
}
const PROPS: CommanderTreeViewProps = {
  toolbarHost: undefined,
  toolbar: {
    title: 'Abilities',
    filterLabel: 'Filter abilities',
    selected: 'all',
    summary: '0/2 learned',
    options: [
      { value: 'all', label: 'All abilities', artworkUrl: undefined },
      { value: '0', label: 'Attack', artworkUrl: '/attack.png' },
    ],
    onFilter: vi.fn(),
  },
  introduction: 'Two Master skills unlock their shared ability.',
  masteryTitle: '1/2 Master skills',
  masteryOpen: false,
  expanded: [10],
  skills: [
    {
      skillId: 0,
      name: 'Attack',
      icon: ATTACK,
      rank: RANK,
      valueLabel: '4/5',
      choice: { choiceId: 0, label: 'Improve', selected: false },
    },
    {
      skillId: 1,
      name: 'Defense',
      icon: { skillId: 1, artworkUrl: '/defense.png' },
      rank: { value: 0, maximum: 5, label: 'Defense : 0/5' },
      valueLabel: '0/5',
      choice: undefined,
    },
  ],
  requirementsLabel: 'Master ranks required',
  abilities: [STRIKE, SHIELD],
  onSelect: vi.fn(),
}

it('keeps mastery independent and opens only the ability selected by the player', async () => {
  const user = userEvent.setup()
  const onSelect = vi.fn()

  render(<CommanderTreeView {...PROPS} onSelect={onSelect} />)

  const mastery = screen.getByRole('button', { name: '1/2 Master skills' })
  const strike = screen.getByRole('button', { name: /Strike/u })
  const shield = screen.getByRole('button', { name: /Shield/u })

  expect(strike).toHaveAttribute('aria-expanded', 'true')
  expect(shield).toHaveAttribute('aria-expanded', 'false')

  await user.click(screen.getByRole('button', { name: 'Choose this ability' }))
  await user.click(mastery)
  await user.click(screen.getByRole('button', { name: 'Improve' }))
  await user.click(shield)

  expect(mastery).toHaveAttribute('aria-expanded', 'true')
  expect(strike).toHaveAttribute('aria-expanded', 'false')
  expect(shield).toHaveAttribute('aria-expanded', 'true')
  expect(onSelect.mock.calls).toEqual([[10], [0]])

  await user.click(shield)

  expect(shield).toHaveAttribute('aria-expanded', 'false')
})

it('sends the chosen skill and can clear the filter', async () => {
  const user = userEvent.setup()
  const onFilter = vi.fn()
  const { rerender } = render(
    <CommanderTreeToolbar {...PROPS.toolbar} onFilter={onFilter} />,
  )

  await user.click(screen.getByRole('combobox', { name: 'Filter abilities' }))
  await user.click(screen.getByRole('option', { name: 'Attack' }))
  rerender(
    <CommanderTreeToolbar
      {...PROPS.toolbar}
      onFilter={onFilter}
      selected="0"
    />,
  )
  await user.click(screen.getByRole('combobox', { name: 'Filter abilities' }))
  await user.click(screen.getByRole('option', { name: 'All abilities' }))

  expect(onFilter.mock.calls).toEqual([[0], [null]])
})

it('leaves toolbar ownership to the sibling when a host is supplied', () => {
  render(<section aria-label="Toolbar host" />)

  const toolbarHost = screen.getByRole('region', { name: 'Toolbar host' })

  render(<CommanderTreeView {...PROPS} toolbarHost={toolbarHost} />)

  expect(
    screen.queryByRole('combobox', { name: 'Filter abilities' }),
  ).not.toBeInTheDocument()
  expect(screen.getByText(PROPS.introduction)).toBeVisible()
})
