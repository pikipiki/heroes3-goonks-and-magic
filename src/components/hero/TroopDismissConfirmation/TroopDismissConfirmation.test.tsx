import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { TroopDismissConfirmation } from './TroopDismissConfirmation'

const TITLE = 'Dismiss this troop?'
const BODY =
  'All creatures in this stack will leave your army permanently. They will not remain on the map.'

it('renders the dismissal heading and explanation', () => {
  render(<TroopDismissConfirmation title={TITLE} body={BODY} />)

  expect(
    screen.getByRole('heading', { level: 3, name: TITLE }),
  ).toBeInTheDocument()
  expect(screen.getByText(BODY)).toBeInTheDocument()
})
