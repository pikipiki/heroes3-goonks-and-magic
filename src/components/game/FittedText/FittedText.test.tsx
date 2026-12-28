import { render } from '@testing-library/react'
import { expect, it } from 'vitest'
import { FittedText } from './FittedText'

function MissingTypographyTarget(): null {
  return null
}

it('reports when the typography target does not mount', () => {
  function mountWithoutTarget(): void {
    render(<FittedText component={MissingTypographyTarget}>Name</FittedText>)
  }

  expect(mountWithoutTarget).toThrow(
    'Fitted text requires a mounted typography node',
  )
})
