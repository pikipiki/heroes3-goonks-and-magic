import { render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'

import { OnlineScenarioRow } from './OnlineScenarioRow'

function verifiesScenarioButton(): void {
  const scenarioButtonName = 'Attack on Titan'
  const emptyScenarioDetails = ''

  render(
    <OnlineScenarioRow
      identifier={12}
      name={scenarioButtonName}
      details={emptyScenarioDetails}
      selected
      disabled={false}
    />,
  )

  const scenarioButton = screen.getByRole('button', {
    name: scenarioButtonName,
  })

  expect(scenarioButton).toHaveAttribute('aria-pressed', 'true')
}

it('exposes the accessible label and pressed state', verifiesScenarioButton)

it('retains the selected map preview and unavailable state', () => {
  const mountPreview = vi.fn()

  render(
    <OnlineScenarioRow
      identifier={8}
      name="Dragon Pass"
      details="Two players"
      selected={false}
      disabled
      mountPreview={mountPreview}
    />,
  )

  const choice = screen.getByRole('button', { name: /Dragon Pass/u })

  expect(choice).toBeDisabled()
  expect(choice).toHaveAttribute('aria-pressed', 'false')
  expect(mountPreview).toHaveBeenCalledWith(screen.getByAltText(''))
})
