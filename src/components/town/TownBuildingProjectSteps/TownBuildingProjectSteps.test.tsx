import { render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'

import { TownBuildingProjectSteps } from './TownBuildingProjectSteps'

it('renders the labelled tablist and current step', () => {
  const projectSteps = [
    { id: 1, label: 'Fondations', completed: true },
    { id: 2, label: 'Charpente', completed: false },
  ]

  render(
    <TownBuildingProjectSteps
      label="Étapes du projet"
      activeId={2}
      steps={projectSteps}
    />,
  )

  const tablist = screen.getByRole('tablist', {
    name: 'Étapes du projet',
  })
  const foundationsTab = within(tablist).getByRole('tab', {
    name: 'Fondations',
  })
  const frameTab = within(tablist).getByRole('tab', {
    name: 'Charpente',
  })

  expect(tablist).toHaveAttribute('data-ui-stepper')
  expect(foundationsTab).toHaveAttribute('data-building-project-step', '1')
  expect(foundationsTab).toHaveAttribute('data-mui-component', 'StepButton')
  expect(frameTab).toHaveAttribute('data-building-project-step', '2')
  expect(frameTab).toHaveAttribute('data-mui-component', 'StepButton')
  expect(foundationsTab).not.toHaveAttribute('aria-current')
  expect(frameTab).toHaveAttribute('aria-current', 'step')
})

it('renders no current step when no step is active', () => {
  const projectSteps = [
    { id: 1, label: 'Fondations', completed: true },
    { id: 2, label: 'Charpente', completed: false },
  ]

  render(
    <TownBuildingProjectSteps
      label="Étapes du projet"
      activeId={undefined}
      steps={projectSteps}
    />,
  )

  const tablist = screen.getByRole('tablist', {
    name: 'Étapes du projet',
  })
  const foundationsTab = within(tablist).getByRole('tab', {
    name: 'Fondations',
  })
  const frameTab = within(tablist).getByRole('tab', {
    name: 'Charpente',
  })

  expect(foundationsTab).not.toHaveAttribute('aria-current')
  expect(frameTab).not.toHaveAttribute('aria-current')
})
