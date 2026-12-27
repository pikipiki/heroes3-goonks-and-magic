import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { AssetDownloadRow } from './AssetDownloadRow'

const props = {
  filename: 'game.pak',
  fullPath: 'data/game.pak',
  progressLabel: '42 % · 4,2 Mo / 10 Mo',
}

it('shows the filename and progress', () => {
  const { filename, fullPath, progressLabel } = props

  render(<AssetDownloadRow {...props} />)

  expect(screen.getByLabelText(fullPath)).toHaveTextContent(filename)
  expect(screen.getByText(progressLabel)).toBeInTheDocument()
})
