import { render, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { localeSession } from '../../../browser/locale-state.mjs'
import { SaveChoiceContainer } from './SaveChoiceContainer'
import type { SavedGamesView } from '../../../utils/savedGamesView.types'

const READY: SavedGamesView = {
  saves: [
    { index: 0, name: 'Castle', scenario: 'Dragon Pass' },
    { index: 1, name: 'Duel' },
  ],
  selectedIndex: 0,
  selectedName: 'Dragon Pass · Castle',
  shownName: 'Dragon Pass · Castle',
  progress: 'ready',
  busy: false,
  locked: false,
  autosaveSelected: false,
}

const SELECTING: SavedGamesView = {
  ...READY,
  shownName: 'Duel',
  progress: 'selecting',
  busy: true,
  locked: true,
}

beforeEach(() => {
  localeSession.language = 'en'
})

it('asks the engine for another save and waits for its answer', async () => {
  const user = userEvent.setup()
  const onChoose = vi.fn()

  const { rerender } = render(
    <SaveChoiceContainer
      root={document.body}
      view={READY}
      onChoose={onChoose}
    />,
  )

  await user.click(screen.getByRole('button', { name: /Dragon Pass/u }))
  await user.click(screen.getByRole('button', { name: 'Duel' }))

  expect(onChoose).toHaveBeenCalledExactlyOnceWith(1)

  rerender(
    <SaveChoiceContainer
      root={document.body}
      view={SELECTING}
      onChoose={onChoose}
    />,
  )

  await waitFor(() =>
    expect(
      screen.queryByRole('dialog', { hidden: true }),
    ).not.toBeInTheDocument(),
  )

  expect(
    screen.getByRole('button', { name: /Selecting scenario…/u }),
  ).toBeDisabled()
})

it('sends nothing when the player picks the current save again', async () => {
  const user = userEvent.setup()
  const onChoose = vi.fn()

  render(
    <SaveChoiceContainer
      root={document.body}
      view={READY}
      onChoose={onChoose}
    />,
  )

  await user.click(screen.getByRole('button', { name: /Dragon Pass/u }))
  await user.click(screen.getByRole('button', { name: 'Dragon Pass · Castle' }))
  await waitFor(() =>
    expect(
      screen.queryByRole('dialog', { hidden: true }),
    ).not.toBeInTheDocument(),
  )

  expect(onChoose).not.toHaveBeenCalled()
  expect(screen.getByRole('button', { name: /Dragon Pass/u })).toHaveFocus()
})

it('closes the list without a choice', async () => {
  const user = userEvent.setup()

  render(
    <SaveChoiceContainer
      root={document.body}
      view={READY}
      onChoose={vi.fn()}
    />,
  )

  await user.click(screen.getByRole('button', { name: /Dragon Pass/u }))
  await user.click(screen.getByRole('button', { name: 'Close' }))
  await waitFor(() =>
    expect(
      screen.queryByRole('dialog', { hidden: true }),
    ).not.toBeInTheDocument(),
  )
})

it('waits for the list, then asks for a save', () => {
  const { rerender } = render(
    <SaveChoiceContainer
      root={document.body}
      view={{ ...SELECTING, saves: [], shownName: '', progress: 'loading' }}
      onChoose={vi.fn()}
    />,
  )

  expect(screen.getByRole('button')).toHaveTextContent('Loading scenarios…')

  rerender(
    <SaveChoiceContainer
      root={document.body}
      view={{ ...READY, saves: [], shownName: '', progress: 'empty' }}
      onChoose={vi.fn()}
    />,
  )

  expect(screen.getByRole('button')).toHaveTextContent('Choose save')
  expect(screen.getByRole('button')).toBeDisabled()
})
