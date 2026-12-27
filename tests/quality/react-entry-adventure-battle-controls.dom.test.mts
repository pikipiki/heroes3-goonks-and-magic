import '@testing-library/jest-dom/vitest'
import { screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import {
  disposeMaterialRoot,
  showBattleLastSpellLabel,
  showHeroRosterScrollButton,
} from '../../src/main.tsx'

const menu = document.createElement('main')

beforeEach(() => {
  document.body.replaceChildren(menu)
})

afterEach(() => {
  disposeMaterialRoot(menu, false)
})

it('mounts the last acknowledged spell in the shared runtime', () => {
  showBattleLastSpellLabel(menu, {
    label: 'Last spell',
    spellName: 'Magic Arrow',
  })

  expect(screen.getByRole('status')).toHaveTextContent(
    'Last spell : Magic Arrow',
  )
})

it('mounts the unavailable previous hero control in the shared runtime', () => {
  showHeroRosterScrollButton(menu, {
    direction: -1,
    label: 'Previous heroes',
    disabled: true,
  })

  expect(screen.getByRole('button', { name: 'Previous heroes' })).toBeDisabled()
})
