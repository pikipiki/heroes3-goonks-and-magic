import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { StorageSizes } from './StorageSizes'

it('gives the size of each kind of file', () => {
  render(
    <StorageSizes
      sizes={[
        { name: 'Game files', size: '2 KB' },
        { name: 'Saves', size: '1 KB · 1 file' },
      ]}
    />,
  )

  const [files, saves] = screen.getAllByRole('definition')

  expect(files).toHaveTextContent('2 KB')
  expect(saves).toHaveTextContent('1 KB · 1 file')
  expect(screen.getAllByRole('term')).toHaveLength(2)
})
