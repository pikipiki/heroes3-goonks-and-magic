import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { SetupChoiceCard } from './SetupChoiceCard'

const PICTURE = './web/h3-theme/adventure-map.svg'

it('shows the current choice and opens the list', async () => {
  const user = userEvent.setup()
  const onOpen = vi.fn()

  render(
    <SetupChoiceCard
      title="Saved game"
      summary="Saved adventure"
      choice="Dragon Pass"
      hint="Choose save ›"
      picture={PICTURE}
      onOpen={onOpen}
    />,
  )

  const card = screen.getByRole('button', { name: /Dragon Pass/u })

  await user.click(card)

  expect(card).toHaveAttribute('aria-haspopup', 'dialog')
  expect(onOpen).toHaveBeenCalledOnce()
})

it('replaces the choice with the wait message', () => {
  render(
    <SetupChoiceCard
      title="Saved game"
      summary="Saved adventure"
      choice="Dragon Pass"
      hint="Please wait…"
      picture={PICTURE}
      busyMessage="Loading scenarios…"
      disabled
      onOpen={vi.fn()}
    />,
  )

  expect(screen.queryByText('Dragon Pass')).not.toBeInTheDocument()
  expect(
    screen.getByRole('button', { name: /Loading scenarios…/u }),
  ).toBeDisabled()
})
