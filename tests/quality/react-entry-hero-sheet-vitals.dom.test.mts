import { act, render, screen } from '@testing-library/react'
import { createElement } from 'react'
import { expect, it } from 'vitest'

import { showHeroArtifactSetBonuses } from '../../src/pages/HeroSheet/mountHeroArtifactSetBonuses'
import { showHeroCampaignEffects } from '../../src/pages/HeroSheet/mountHeroCampaignEffects'
import { showHeroSheetVitals } from '../../src/pages/HeroSheet/mountHeroSheetVitals'
import { disposeMaterialRoot } from '../../src/providers/material/runtime.mjs'

it('mounts the two vital readings into the hero panel', () => {
  const { unmount } = render(createElement('main'))

  const host = screen.getByRole('main')

  act(() => {
    showHeroSheetVitals(host, {
      mana: { text: '8 / 12 mana', iconIndex: 0 },
      experience: { text: '1,234 XP' },
    })
  })

  expect(screen.getByText('8 / 12 mana')).toBeTruthy()
  expect(screen.getByText('1,234 XP')).toBeTruthy()

  act(() => {
    disposeMaterialRoot(host, false)
  })
  unmount()
})

it('mounts current and upcoming artifact bonuses into the hero panel', () => {
  const { unmount } = render(createElement('main'))

  const host = screen.getByRole('main')

  act(() => {
    showHeroArtifactSetBonuses(host, {
      currentTitle: 'Current bonuses',
      emptyLabel: 'No active bonus.',
      current: [{ key: 'strength', label: 'Attack +2' }],
      next: {
        title: 'Three artifacts',
        effects: [{ key: 'morale', label: 'Morale +1' }],
      },
    })
  })

  expect(screen.getByRole('heading', { name: 'Current bonuses' })).toBeTruthy()
  expect(screen.getByRole('heading', { name: 'Three artifacts' })).toBeTruthy()
  expect(screen.getByText('Attack +2')).toBeTruthy()
  expect(screen.getByText('Morale +1')).toBeTruthy()

  act(() => {
    disposeMaterialRoot(host, false)
  })
  unmount()
})

it('mounts the campaign effect readings in the native hero panel', () => {
  const { unmount } = render(createElement('main'))

  const host = screen.getByRole('main')

  act(() => {
    showHeroCampaignEffects(host, {
      title: 'Campaign effects',
      effects: [{ key: 'gold', label: 'Gold: +500 per day' }],
    })
  })

  expect(screen.getByRole('heading', { name: 'Campaign effects' })).toBeTruthy()
  expect(screen.getByRole('listitem').textContent).toBe('Gold: +500 per day')

  act(() => {
    disposeMaterialRoot(host, false)
  })
  unmount()
})
