import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { localeSession } from '../../../browser/locale-state.mjs'
import { DifficultyContainer } from './DifficultyContainer'

beforeEach(() => {
  localeSession.language = 'en'
})

it('explains the chosen level and sends another one', async () => {
  const user = userEvent.setup()
  const onChoose = vi.fn()

  render(<DifficultyContainer level={1} disabled={false} onChoose={onChoose} />)

  expect(screen.getByRole('radio', { name: 'Normal' })).toBeChecked()
  expect(screen.getByText('The classic challenge')).toBeInTheDocument()

  await user.click(screen.getByRole('radio', { name: 'Impossible' }))

  expect(onChoose).toHaveBeenCalledExactlyOnceWith(4)
})
