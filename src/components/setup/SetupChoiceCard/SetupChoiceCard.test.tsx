import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { SetupChoiceCard } from './SetupChoiceCard'

const PICTURE = <img src="./web/h3-theme/adventure-map.svg" alt="" />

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

it('tells when its list is about to open', () => {
  render(
    <SetupChoiceCard
      control="castle"
      title="Your castle"
      summary="Starting faction"
      choice="Conflux"
      hint="Choose castle"
      picture={PICTURE}
      opening
      onOpen={vi.fn()}
    />,
  )

  expect(screen.getByRole('region', { name: 'Your castle' })).toHaveAttribute(
    'data-control',
    'castle',
  )
  expect(screen.getByRole('button', { name: /Conflux/u })).toHaveAttribute(
    'aria-busy',
    'true',
  )
})
