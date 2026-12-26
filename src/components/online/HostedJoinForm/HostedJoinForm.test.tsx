import { act, render, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { HostedJoinForm } from './HostedJoinForm'
import { createHostedJoinFixture } from './HostedJoinForm.fixture'
import type {
  HostedJoinFormServices,
  HostedJoinFormState,
} from '../../../browser/hosted-join-form.types.mjs'

const AVAILABLE: HostedJoinFormState = { kind: 'invite', pending: false }
const INVITATION_CODE = 'A b C d'

it('submits the entered invitation once with Enter', async () => {
  const user = userEvent.setup()
  const connect = vi
    .fn<HostedJoinFormServices['connect']>()
    .mockResolvedValue(undefined)
  const services = createHostedJoinFixture('en', AVAILABLE, connect)

  render(<HostedJoinForm services={services} />)

  const input = screen.getByRole('textbox', { name: 'Invitation code' })

  await user.type(input, INVITATION_CODE)
  await user.keyboard('{Enter}')

  await waitFor(() => {
    expect(connect).toHaveBeenCalledExactlyOnceWith({ code: INVITATION_CODE })
  })
})

it('associates the match-number error with the field and returns focus', async () => {
  const user = userEvent.setup()
  const connect = vi
    .fn<HostedJoinFormServices['connect']>()
    .mockResolvedValue(undefined)
  const services = createHostedJoinFixture('fr', AVAILABLE, connect)

  render(<HostedJoinForm services={services} />)

  const input = screen.getByRole('textbox', { name: 'Code d’invitation' })

  await user.type(input, '#abcdef')
  await user.click(screen.getByRole('button', { name: 'Rejoindre la partie' }))

  const alert = await screen.findByRole('alert')

  expect(alert).toHaveTextContent('Ceci est le numéro de la partie.')
  expect(input).toHaveAccessibleDescription(/Ceci est le numéro de la partie/u)
  expect(input).toBeInvalid()
  expect(connect).not.toHaveBeenCalled()

  await waitFor(() => {
    expect(input).toHaveFocus()
  })
})

it('clears the invitation on mode change and masks the personal code', async () => {
  const user = userEvent.setup()
  const connect = vi
    .fn<HostedJoinFormServices['connect']>()
    .mockResolvedValue(undefined)
  const services = createHostedJoinFixture('en', AVAILABLE, connect)

  render(<HostedJoinForm services={services} />)
  await user.type(
    screen.getByRole('textbox', { name: 'Invitation code' }),
    'AB',
  )
  await user.click(screen.getByRole('button', { name: 'My personal code' }))

  const input = screen.getByLabelText('Personal resume code')
  const resume = screen.getByRole('button', { name: 'Resume my seat' })

  expect(input).toHaveAttribute('type', 'password')
  expect(input).toHaveValue('')
  expect(input).toHaveAccessibleDescription(
    /Resume your seat on another device/u,
  )

  await user.type(input, '12')
  await user.click(resume)

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Paste your personal code to resume your seat.',
  )
  expect(connect).not.toHaveBeenCalled()
})

it('keeps the submit and mode buttons disabled until connection settles', async () => {
  const user = userEvent.setup()
  let finishConnection: (() => void) | undefined
  const completion = new Promise<void>((resolve) => {
    finishConnection = resolve
  })
  const connect = vi
    .fn<HostedJoinFormServices['connect']>()
    .mockReturnValue(completion)
  const services = createHostedJoinFixture('en', AVAILABLE, connect)

  render(<HostedJoinForm services={services} />)

  const input = screen.getByRole('textbox', { name: 'Invitation code' })
  const submit = screen.getByRole('button', { name: 'Join game' })
  const personal = screen.getByRole('button', { name: 'My personal code' })

  await user.type(input, INVITATION_CODE)
  await user.click(submit)

  expect(connect).toHaveBeenCalledOnce()
  expect(submit).toBeDisabled()
  expect(personal).toBeDisabled()

  await act(async () => {
    finishConnection?.()
    await completion
  })

  expect(submit).toBeEnabled()
  expect(personal).toBeEnabled()
})

it('exposes the typed code and lets the owner clear and blur it', async () => {
  const user = userEvent.setup()
  const connect = vi
    .fn<HostedJoinFormServices['connect']>()
    .mockResolvedValue(undefined)
  const formRef = vi.fn<HostedJoinFormServices['formRef']>()
  const services = createHostedJoinFixture('en', AVAILABLE, connect)

  render(<HostedJoinForm services={{ ...services, formRef }} />)

  const input = screen.getByRole('textbox', { name: 'Invitation code' })

  await user.type(input, INVITATION_CODE)

  const handle = formRef.mock.lastCall?.[0]

  expect(handle?.readCode()).toBe(INVITATION_CODE)
  expect(input).toHaveFocus()

  act(() => {
    handle?.clearCode()
    handle?.blurCode()
  })

  expect(input).toHaveValue('')
  expect(input).not.toHaveFocus()
})

it('returns from a personal code to invitation validation', async () => {
  const user = userEvent.setup()
  const connect = vi
    .fn<HostedJoinFormServices['connect']>()
    .mockResolvedValue(undefined)
  const initial: HostedJoinFormState = { kind: 'personal', pending: false }
  const services = createHostedJoinFixture('en', initial, connect)

  render(<HostedJoinForm services={services} />)

  await user.type(screen.getByLabelText('Personal resume code'), '12')
  await user.click(screen.getByRole('button', { name: 'Invitation' }))

  const input = screen.getByRole('textbox', { name: 'Invitation code' })

  expect(input).toHaveValue('')

  await user.type(input, 'AB')
  await user.click(screen.getByRole('button', { name: 'Join game' }))

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Enter the four-letter invitation code.',
  )
  expect(input).toBeInvalid()
  expect(connect).not.toHaveBeenCalled()
})
