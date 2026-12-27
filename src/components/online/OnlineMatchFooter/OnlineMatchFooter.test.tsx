import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { OnlineMatchFooter } from './OnlineMatchFooter'

import type { OnlineMatchFooterProps } from './OnlineMatchFooter.types'

it('renders waiting and start states', () => {
  const waitingProps: OnlineMatchFooterProps = {
    kind: 'waiting',
    label: 'Waiting',
  }
  const startProps: OnlineMatchFooterProps = {
    kind: 'start',
    label: 'Start match',
    disabled: true,
  }

  const { rerender } = render(<OnlineMatchFooter {...waitingProps} />)

  expect(screen.getByText('Waiting')).toBeInTheDocument()

  rerender(<OnlineMatchFooter {...startProps} />)

  expect(screen.queryByText('Waiting')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Start match' })).toBeDisabled()
})
