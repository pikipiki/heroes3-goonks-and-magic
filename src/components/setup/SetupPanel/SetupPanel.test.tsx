import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { SetupPanel } from './SetupPanel'

it('titles the settings that it holds', () => {
  render(
    <SetupPanel title="Saved game">
      <button type="button">Choose save</button>
    </SetupPanel>,
  )

  expect(
    screen.getByRole('heading', { level: 2, name: 'Saved game' }),
  ).toBeInTheDocument()
  expect(
    screen.getByRole('button', { name: 'Choose save' }),
  ).toBeInTheDocument()
})
