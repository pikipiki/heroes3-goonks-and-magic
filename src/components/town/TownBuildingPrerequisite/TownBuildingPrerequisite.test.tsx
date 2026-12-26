import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { TownBuildingPrerequisite } from './TownBuildingPrerequisite'

it('renders the building prerequisite wording', () => {
  const instructionText = 'Construis d’abord'
  const buildingLabel = 'Château'

  render(
    <TownBuildingPrerequisite
      instruction={instructionText}
      buildingName={buildingLabel}
    />,
  )

  expect(screen.getByText(instructionText)).toBeInTheDocument()
  expect(screen.getByText(buildingLabel)).toBeInTheDocument()
})
