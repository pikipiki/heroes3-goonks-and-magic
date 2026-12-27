import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { CreatureStats } from './CreatureStats'

it('renders shortened and full stat labels', () => {
  render(
    <CreatureStats
      rows={[
        { key: 'force', name: 'Force', short: 'For', value: '12' },
        { key: 'agilite', name: 'Agilité', short: null, value: '9' },
      ]}
    />,
  )

  expect(
    screen.getByText('Force', { selector: 'span.ui-stat-full' }),
  ).toBeInTheDocument()
  expect(screen.getByTitle('Force')).toHaveTextContent('For')
  expect(screen.getByText('Agilité', { selector: 'dt' })).toBeInTheDocument()
  expect(screen.queryByTitle('Agilité')).not.toBeInTheDocument()
  expect(screen.getByText('12')).toBeInTheDocument()
  expect(screen.getByText('9')).toBeInTheDocument()
})
