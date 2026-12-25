import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { localeSession } from '../../../browser/locale-state.mjs'
import { RandomMapContainer } from './RandomMapContainer'

const TITLE = { name: 'Random map generator' }
const FEWER_PLAYERS = { name: 'Decrease Players on the new map' }
const MORE_PLAYERS = { name: 'Increase Players on the new map' }
const MORE_HUMANS = { name: 'Increase Human players on the new map (hotseat)' }

beforeEach(() => {
  localeSession.language = 'en'
})

it('generates the map that was described', async () => {
  const user = userEvent.setup()
  const onGenerate = vi.fn()

  render(
    <RandomMapContainer
      generating={false}
      disabled={false}
      onGenerate={onGenerate}
    />,
  )

  await user.click(screen.getByRole('button', TITLE))
  await user.click(screen.getByRole('button', MORE_PLAYERS))
  await user.click(screen.getByRole('button', MORE_HUMANS))
  await user.click(screen.getByRole('radio', { name: 'Small' }))
  await user.click(screen.getByRole('checkbox', { name: 'Underground level' }))
  await user.click(screen.getByRole('button', { name: 'Generate and start' }))

  expect(onGenerate).toHaveBeenCalledExactlyOnceWith({
    players: 3,
    humans: 2,
    size: 36,
    underground: true,
  })
})

it('keeps one human when the map has too few players', async () => {
  const user = userEvent.setup()
  const onGenerate = vi.fn()

  render(
    <RandomMapContainer
      generating={false}
      disabled={false}
      onGenerate={onGenerate}
    />,
  )

  await user.click(screen.getByRole('button', TITLE))
  await user.click(screen.getByRole('button', MORE_PLAYERS))
  await user.click(screen.getByRole('button', MORE_HUMANS))
  await user.click(screen.getByRole('button', MORE_HUMANS))
  await user.click(screen.getByRole('button', FEWER_PLAYERS))
  await user.click(screen.getByRole('button', { name: 'Generate and start' }))

  expect(onGenerate).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ players: 2, humans: 1 }),
  )
})

it('locks the settings while the map is on its way', async () => {
  const user = userEvent.setup()

  render(<RandomMapContainer generating disabled onGenerate={vi.fn()} />)

  await user.click(screen.getByRole('button', TITLE))

  expect(screen.getByRole('radio', { name: 'XL' })).toBeDisabled()
  expect(
    screen.getByRole('button', { name: 'Generate and start', busy: true }),
  ).toBeDisabled()
})
