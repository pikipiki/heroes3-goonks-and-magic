import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { OnlineLoginPage } from './OnlineLoginPage'
import type {
  OnlineLoginServices,
  OnlineLoginState,
} from '../../browser/online-login.mjs'

const newPlayer: OnlineLoginState = {
  login: { onlineHasAccount: false, onlineStatus: 'Connection refused' },
  playerName: 'Hero1234',
  submitting: false,
}

function openLogin(login: OnlineLoginState): OnlineLoginServices {
  const services = {
    state: createStateStore(login),
    rename: vi.fn(),
    connect: vi.fn(),
    leave: vi.fn(),
  }

  render(<OnlineLoginPage services={services} />)

  return services
}

beforeEach(() => {
  localeSession.language = 'en'
})

it('asks a new player for a name and connects', async () => {
  const user = userEvent.setup()
  const { rename, connect, leave } = openLogin(newPlayer)
  const field = screen.getByRole('textbox', { name: /^Player name/u })

  expect(field).toHaveValue('Hero1234')
  expect(field).toHaveAccessibleDescription(/4–20 letters/u)
  expect(screen.getByRole('status')).toHaveTextContent('Connection refused')

  await user.type(field, '5')
  await user.click(screen.getByRole('button', { name: 'Connect' }))
  await user.click(screen.getByRole('button', { name: 'Close' }))

  expect(rename).toHaveBeenCalledWith('Hero12345')
  expect(connect).toHaveBeenCalledOnce()
  expect(leave).toHaveBeenCalledOnce()
})

it('locks the form while the engine connects', () => {
  openLogin({ ...newPlayer, submitting: true })

  expect(screen.getByRole('textbox')).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Connecting…' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Close' })).toBeDisabled()
})

it('does not ask a known player for a name', () => {
  openLogin({ ...newPlayer, login: { onlineHasAccount: true } })

  expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Connect' })).toBeEnabled()
})
