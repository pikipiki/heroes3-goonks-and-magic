import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { TroopEquipmentEmpty } from './TroopEquipmentEmpty'

it('shows the instruction when the troop has no item', () => {
  const instruction = 'Aucun objet équipé pour cette troupe.'

  render(<TroopEquipmentEmpty instruction={instruction} />)

  expect(screen.getByText(instruction)).toBeVisible()
})
