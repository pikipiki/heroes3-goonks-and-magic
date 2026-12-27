import { act, render, screen } from '@testing-library/react'
import { createElement } from 'react'
import { expect, it } from 'vitest'

import { showHeroSheetVitals } from '../../src/pages/HeroSheet/mountHeroSheetVitals'
import { disposeMaterialRoot } from '../../src/ui/runtime.mjs'

it('mounts the two vital readings into the hero panel', () => {
  render(createElement('main'))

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
})
