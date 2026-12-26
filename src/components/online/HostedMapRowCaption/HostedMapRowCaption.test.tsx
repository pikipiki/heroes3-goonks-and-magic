import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { HostedMapRowCaption } from './HostedMapRowCaption'

it('renders caption copy without a check mark when unselected', () => {
  render(
    <HostedMapRowCaption
      mapName="Adventure map"
      metadataLabel="2 players"
      selected={false}
    />,
  )

  const mapName = screen.getByText('Adventure map')
  const metadataLabel = screen.getByText('2 players')
  const checkMark = screen.queryByText('✓')

  expect(mapName).toHaveAttribute('translate', 'no')
  expect(metadataLabel).toBeInTheDocument()
  expect(checkMark).not.toBeInTheDocument()
})

it('renders an aria-hidden check mark when selected', () => {
  render(
    <HostedMapRowCaption
      mapName="Adventure map"
      metadataLabel="2 players"
      selected
    />,
  )

  const checkMark = screen.getByText('✓')

  expect(screen.getByText('Adventure map')).toBeInTheDocument()
  expect(screen.getByText('2 players')).toBeInTheDocument()
  expect(checkMark).toHaveAttribute('aria-hidden', 'true')
  expect(checkMark).toHaveClass('lobby-choice-check')
})
