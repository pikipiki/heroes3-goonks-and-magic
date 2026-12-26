import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { createStateStore } from '../../../browser/engine/state-store.mjs'
import { HeroArmySlot, HeroArmySlots } from './HeroArmySlot'
import type {
  HeroArmyPortraitCanvas,
  HeroArmyPortraitImage,
  HeroArmySlotProps,
  HeroArmySlotUnit,
} from './HeroArmySlot.types'

const CANVAS: HeroArmyPortraitCanvas = {
  kind: 'canvas',
  creatureId: '4',
  creatureKey: 'core:archer',
  label: 'Archer',
}
const TROOP: HeroArmySlotUnit = {
  name: 'Archer',
  countLabel: '× 6',
  shooterLabel: 'À distance',
  portrait: CANVAS,
  stats: [
    { key: 'attack', label: 'Attaque', abbreviation: 'ATQ', value: '3' },
    { key: 'rank', label: 'Rang', abbreviation: null, value: '0' },
  ],
}
const SLOT: HeroArmySlotProps = {
  slot: 0,
  slotLabel: '#1',
  accessibleLabel: 'Emplacement libre #1',
  emptyLabel: 'Libre',
  selected: false,
  target: false,
  unit: null,
  paintCanvas: vi.fn(),
}

it('retains the button when the troop is published and then removed', () => {
  const paintCanvas = vi.fn()
  const emptySlot = { ...SLOT, paintCanvas }
  const occupiedSlot = {
    ...emptySlot,
    accessibleLabel: 'Archer × 6',
    selected: true,
    target: true,
    unit: TROOP,
  }
  const store = createStateStore<readonly HeroArmySlotProps[]>([emptySlot])

  render(<HeroArmySlots state={store} />)

  const button = screen.getByRole('button', { name: 'Emplacement libre #1' })

  expect(within(button).getByText('Libre')).toBeInTheDocument()
  expect(button).toHaveAttribute('aria-pressed', 'false')
  expect(button).not.toHaveClass('can-target')

  act(() => store.publish([occupiedSlot]))

  const portrait = within(button).getByLabelText('Archer')

  expect(screen.getByRole('button', { name: 'Archer × 6' })).toBe(button)
  expect(button).toHaveClass('can-target')
  expect(button).toHaveAccessibleDescription(/ATQ.*Rang/u)
  expect(button).toHaveAttribute('aria-pressed', 'true')
  expect(portrait).toHaveAttribute('data-creature-portrait', '4')
  expect(paintCanvas).toHaveBeenCalledWith(portrait)
  expect(within(button).getByTitle('À distance')).toBeInTheDocument()
  expect(within(button).getByText('ATQ')).toBeInTheDocument()
  expect(within(button).getByText('Rang')).toBeInTheDocument()
  expect(within(button).getByText('0')).toBeInTheDocument()

  act(() => store.publish([emptySlot]))

  expect(screen.getByRole('button', { name: 'Emplacement libre #1' })).toBe(
    button,
  )
  expect(within(button).queryByLabelText('Archer')).not.toBeInTheDocument()
  expect(within(button).queryByAltText('Archer')).not.toBeInTheDocument()
})

it('keeps focus when a failed creature image falls back and its source changes', async () => {
  const paintCanvas = vi.fn()
  const player = userEvent.setup()
  const portraitSource = '/assets/archer.png'
  const portraitModel: HeroArmyPortraitImage = {
    kind: 'image',
    source: portraitSource,
    alt: 'Archer',
    fallback: CANVAS,
  }
  const unit: HeroArmySlotUnit = {
    ...TROOP,
    shooterLabel: undefined,
    portrait: portraitModel,
  }
  const slot = { ...SLOT, accessibleLabel: 'Archer × 6', unit, paintCanvas }

  const view = render(<HeroArmySlot {...slot} />)

  const button = screen.getByRole('button', { name: slot.accessibleLabel })
  const portrait = within(button).getByAltText('Archer')

  expect(portrait).toHaveAttribute('src', portraitSource)
  expect(portrait).toHaveAttribute('data-react-hero-portrait')
  expect(screen.queryByTitle('À distance')).not.toBeInTheDocument()
  expect(paintCanvas).not.toHaveBeenCalled()

  await player.click(button)
  fireEvent.error(portrait)

  const fallback = within(button).getByLabelText('Archer')

  expect(fallback).toHaveAttribute('data-creature-portrait', '4')
  expect(paintCanvas).toHaveBeenCalledWith(fallback)
  expect(button).toHaveFocus()

  const source = '/assets/archer-new.png'
  const updatedUnit = { ...unit, portrait: { ...portraitModel, source } }

  view.rerender(<HeroArmySlot {...slot} unit={updatedUnit} />)

  const restored = within(button).getByAltText('Archer')

  expect(restored).toHaveAttribute('src', source)
  expect(screen.getByRole('button', { name: slot.accessibleLabel })).toBe(
    button,
  )
  expect(button).toHaveFocus()
})
