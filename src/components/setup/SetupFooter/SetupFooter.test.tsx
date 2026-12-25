import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { SetupFooter } from './SetupFooter'

it('announces the status and starts the game', async () => {
  const user = userEvent.setup()
  const onStart = vi.fn()

  render(
    <SetupFooter
      status="Ready to play"
      startLabel="Load game"
      onStart={onStart}
    >
      <button type="button">Delete autosave</button>
    </SetupFooter>,
  )

  expect(screen.getByText('Ready to play')).toHaveAttribute(
    'aria-live',
    'polite',
  )
  expect(
    screen.getByRole('button', { name: 'Delete autosave' }),
  ).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Load game' }))

  expect(onStart).toHaveBeenCalledOnce()
})

it('holds the start button until the game can start', () => {
  render(
    <SetupFooter
      status="Loading scenarios…"
      startLabel="Load game"
      startDisabled
      onStart={vi.fn()}
    />,
  )

  expect(screen.getByRole('button', { name: 'Load game' })).toBeDisabled()
})
