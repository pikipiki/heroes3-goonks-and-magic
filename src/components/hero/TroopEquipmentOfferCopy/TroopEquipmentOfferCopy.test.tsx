import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { TroopEquipmentOfferCopy } from './TroopEquipmentOfferCopy'

it('renders the offer label and description', () => {
  const labelText = 'Bannière de troupe'
  const descriptionText = 'Renforce les statistiques de la troupe de 10 %.'

  render(
    <TroopEquipmentOfferCopy label={labelText} description={descriptionText} />,
  )

  expect(screen.getByText(labelText)).toBeInTheDocument()
  expect(screen.getByText(descriptionText)).toBeInTheDocument()
})
