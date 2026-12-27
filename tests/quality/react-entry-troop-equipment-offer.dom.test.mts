import '@testing-library/jest-dom/vitest'
import { screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import {
  disposeMaterialRoot,
  showTroopEquipmentOffer,
} from '../../src/main.tsx'

const offer = document.createElement('main')

beforeEach(() => {
  document.body.replaceChildren(offer)
})

afterEach(() => {
  disposeMaterialRoot(offer, false)
})

it('mounts the equipment offer text through the shared entry point', () => {
  showTroopEquipmentOffer(offer, 24, {
    label: 'Ring of Life',
    description: 'Adds health to the equipped troop.',
  })

  expect(screen.getByText('Ring of Life')).toBeVisible()
  expect(screen.getByText('Adds health to the equipped troop.')).toBeVisible()
})
