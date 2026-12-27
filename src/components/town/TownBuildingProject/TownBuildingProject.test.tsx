import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'

import { TownBuildingProject } from './TownBuildingProject'

it('expands the project with its current construction step and reports collapse', async () => {
  const user = userEvent.setup()
  const onExpanded = vi.fn()

  render(
    <TownBuildingProject
      label="Dépendances de construction"
      goalLabel="Objectif"
      goalName="Citadelle"
      expanded={false}
      steps={{
        label: 'Étapes de construction',
        activeId: 1,
        steps: [{ id: 1, label: 'Fort', completed: true }],
      }}
      onExpanded={onExpanded}
    />,
  )

  const goal = screen.getByRole('button', { name: /Objectif\s*Citadelle/ })

  expect(goal).toHaveAttribute('aria-expanded', 'false')

  await user.click(goal)

  expect(goal).toHaveAttribute('aria-expanded', 'true')
  expect(
    screen.getByRole('tablist', { name: 'Étapes de construction' }),
  ).toBeInTheDocument()
  expect(screen.getByRole('tab', { name: 'Fort' })).toHaveAttribute(
    'data-building-project-step',
    '1',
  )

  await user.click(goal)

  expect(goal).toHaveAttribute('aria-expanded', 'false')
  expect(onExpanded).toHaveBeenNthCalledWith(1, true)
  expect(onExpanded).toHaveBeenNthCalledWith(2, false)
})
