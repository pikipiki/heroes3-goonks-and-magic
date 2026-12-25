import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { RecruitPortrait } from './RecruitPortrait'

const PIKEMAN = { id: 1, key: 'core:pikeman', name: 'Pikeman', icon: 'p.png' }

it('replaces a native picture that cannot be loaded', () => {
  const { rerender } = render(
    <RecruitPortrait unit={PIKEMAN} picture="./missing.png" />,
  )

  fireEvent.error(screen.getByRole('img', { name: 'Pikeman' }))

  expect(screen.getByRole('img', { name: 'Pikeman' })).toHaveAttribute(
    'data-creature-key',
    'core:pikeman',
  )

  rerender(<RecruitPortrait unit={PIKEMAN} picture="./other.png" />)

  expect(screen.getByRole('img', { name: 'Pikeman' })).toHaveAttribute(
    'src',
    './other.png',
  )
})
