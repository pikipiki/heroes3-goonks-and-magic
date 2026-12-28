import '@testing-library/jest-dom/vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createElement } from 'react'
import { expect, it, vi } from 'vitest'

import { readMessage } from '../../src/i18n/messages'
import {
  showCreatureDetailTabs,
  showCreatureExperience,
  showCreatureInspectionDescription,
  showCreatureSheetHeading,
  showRecruitNarrative,
} from '../../src/pages/CreatureDetail/mountCreatureDetailTabs'
import { disposeMaterialRoot } from '../../src/providers/material/runtime.mjs'

const SHEET_LABEL = readMessage('creatureDetail.sheet', 'en')
const DESCRIPTION_LABEL = readMessage('creatureDetail.description', 'en')
const STATISTICS_LABEL = readMessage('creatureDetail.experience', 'en')

async function changesMountedSelection(): Promise<void> {
  const handleSelect = vi.fn()
  const user = userEvent.setup()

  render(createElement('main'))

  const host = screen.getByRole('main')

  act(() => {
    showCreatureDetailTabs(host, {
      selected: 'description',
      label: SHEET_LABEL,
      descriptionLabel: DESCRIPTION_LABEL,
      statisticsLabel: STATISTICS_LABEL,
      onSelect: handleSelect,
    })
  })

  const statistics = screen.getByRole('tab', { name: STATISTICS_LABEL })

  await user.click(statistics)

  expect(statistics).toHaveAttribute('aria-selected', 'true')
  expect(handleSelect).toHaveBeenCalledWith('statistics')
  expect(screen.getByRole('tabpanel')).toHaveAttribute('tabindex', '0')

  act(() => {
    disposeMaterialRoot(host, false)
  })
}

it(
  'keeps the mounted tabs and the selected state in sync',
  changesMountedSelection,
)

it('replaces the title through its React owner during a recruitment change', () => {
  render(createElement('h2'))

  const title = screen.getByRole('heading', { level: 2 })
  const firstName = readMessage('creaturePortrait.fallback', 'en')
  const nextName = readMessage('creaturePortrait.fallback', 'fr')

  act(() => {
    showCreatureSheetHeading(title, { name: firstName })
  })

  expect(title).toHaveTextContent(firstName)

  act(() => {
    showCreatureSheetHeading(title, { name: nextName })
  })

  expect(title).toHaveTextContent(nextName)

  act(() => {
    disposeMaterialRoot(title, false)
  })
})

it('mounts the recruitment narrative in its presentation host', () => {
  render(createElement('main', { 'aria-label': 'Recruitment' }))

  const host = screen.getByRole('main', { name: 'Recruitment' })
  const abilityHeading = readMessage('recruitment.abilities', 'en')
  const emptyAbilityLabel = readMessage('recruitment.noAbilities', 'en')

  act(() => {
    showRecruitNarrative(host, {
      abilityHeading,
      emptyAbilityLabel,
      abilities: [],
    })
  })

  expect(screen.getByText(emptyAbilityLabel)).toBeVisible()

  act(() => {
    disposeMaterialRoot(host, false)
  })
})

it('replaces the creature description with experience within the existing panel', () => {
  render(createElement('main', { 'aria-label': 'Creature detail' }))

  const host = screen.getByRole('main', { name: 'Creature detail' })

  act(() => {
    showCreatureInspectionDescription(host, {
      rows: [{ key: 'attack', name: 'Attack', short: 'Atk', value: '4' }],
      description: 'This creature moves on the ground.',
      abilityHeading: 'Special abilities',
      emptyAbilityLabel: 'No special abilities.',
      abilities: [],
      spells: null,
    })
  })

  expect(screen.getByText('This creature moves on the ground.')).toBeVisible()
  expect(screen.getByText('No special abilities.')).toBeVisible()

  act(() => {
    showCreatureExperience(host, {
      stats: null,
      sectionLabel: 'Troop experience',
      rankLabel: 'Rank 2 / 10',
      rank: 2,
      maximumRank: 10,
      experienceText: '250 XP',
      progress: null,
      bonusesLabel: 'Current rank bonuses',
      bonuses: [],
      hasPreview: false,
    })
  })

  expect(screen.getByRole('region', { name: 'Troop experience' })).toBeVisible()
  expect(screen.getByText('250 XP')).toBeVisible()
  expect(screen.queryByText('No special abilities.')).toBeNull()

  act(() => {
    showRecruitNarrative(host, {
      movementLabel: 'Ground',
      abilityHeading: 'Special abilities',
      emptyAbilityLabel: 'No special abilities.',
      abilities: [],
    })
  })

  expect(screen.getByText('Ground')).toBeVisible()
  expect(screen.queryByRole('region', { name: 'Troop experience' })).toBeNull()

  act(() => {
    disposeMaterialRoot(host, false)
  })
})
