import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { ChoicePicker } from './ChoicePicker'

const PICTURE = './web/h3-theme/adventure-map.svg'

const LABELS = {
  title: 'Saved game',
  close: 'Close',
  back: 'Back',
  search: 'Search',
  searchField: 'Search choices',
  searchHint: 'Search…',
  empty: 'No matching choices.',
}

const FOREST = { id: 3, label: 'Forêt enchantée' }
const DRAGON_PASS = { id: 7, label: 'Dragon Pass' }

it('finds a choice without its accents and returns it', async () => {
  const user = userEvent.setup()
  const onChoose = vi.fn()

  render(
    <ChoicePicker
      open
      container={document.body}
      labels={LABELS}
      picture={PICTURE}
      choices={[FOREST, DRAGON_PASS]}
      onChoose={onChoose}
      onClose={vi.fn()}
    />,
  )

  await user.type(
    screen.getByRole('searchbox', { name: 'Search choices' }),
    ' FORET ',
  )

  expect(
    screen.queryByRole('button', { name: 'Dragon Pass' }),
  ).not.toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Forêt enchantée' }))

  expect(onChoose).toHaveBeenCalledExactlyOnceWith(FOREST)
})

it('says when no choice matches', async () => {
  const user = userEvent.setup()

  render(
    <ChoicePicker
      open
      container={document.body}
      labels={LABELS}
      picture={PICTURE}
      choices={[FOREST]}
      onChoose={vi.fn()}
      onClose={vi.fn()}
    />,
  )

  expect(screen.queryByText('No matching choices.')).not.toBeInTheDocument()

  await user.type(screen.getByRole('searchbox'), 'castle')

  expect(screen.getByText('No matching choices.')).toBeInTheDocument()
})

it('closes from its header and from its footer', async () => {
  const user = userEvent.setup()
  const onClose = vi.fn()

  render(
    <ChoicePicker
      open
      container={document.body}
      labels={LABELS}
      picture={PICTURE}
      choices={[FOREST]}
      onChoose={vi.fn()}
      onClose={onClose}
    />,
  )

  expect(screen.getByRole('dialog', { name: 'Saved game' })).toBeVisible()

  await user.click(screen.getByRole('button', { name: 'Close' }))
  await user.click(screen.getByRole('button', { name: 'Back' }))

  expect(onClose).toHaveBeenCalledTimes(2)
})
