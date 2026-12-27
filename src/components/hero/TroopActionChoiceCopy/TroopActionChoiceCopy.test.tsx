import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { TroopActionChoiceCopy } from './TroopActionChoiceCopy'

const TITLE = 'Renvoyer'
const DESCRIPTION = 'La troupe part définitivement.'

it('displays the title and description', () => {
  render(<TroopActionChoiceCopy title={TITLE} description={DESCRIPTION} />)

  expect(screen.getByText(TITLE)).toBeInTheDocument()
  expect(screen.getByText(DESCRIPTION)).toBeInTheDocument()
})
