import { render, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { localeSession } from '../../../browser/locale-state.mjs'
import { WogRulesContainer } from './WogRulesContainer'
import type { LobbyRules } from '../../../utils/lobbyView.types'

const RULES: LobbyRules = {
  values: [-1, 1, 0, 0, 0, 0],
  status: 'settled',
}

beforeEach(() => {
  localeSession.language = 'en'
})

it('sends the rule and its new value', async () => {
  const user = userEvent.setup()
  const onChoose = vi.fn()

  render(
    <WogRulesContainer rules={RULES} disabled={false} onChoose={onChoose} />,
  )

  await user.click(screen.getByRole('button', { name: 'Options WoG' }))

  const experience = screen.getByRole('radiogroup', {
    name: 'Troop experience',
  })

  expect(within(experience).getByRole('radio', { name: 'On' })).toBeChecked()

  await user.click(within(experience).getByRole('radio', { name: 'Map' }))

  expect(onChoose).toHaveBeenCalledExactlyOnceWith(1, -1)
})

it('keeps the focus on the rule while the engine applies it', async () => {
  const user = userEvent.setup()

  const { rerender } = render(
    <WogRulesContainer rules={RULES} disabled={false} onChoose={vi.fn()} />,
  )

  function waitForEngine(): void {
    rerender(
      <WogRulesContainer
        rules={{ ...RULES, status: 'pending' }}
        disabled
        onChoose={waitForEngine}
      />,
    )
  }

  rerender(
    <WogRulesContainer
      rules={RULES}
      disabled={false}
      onChoose={waitForEngine}
    />,
  )
  await user.click(screen.getByRole('button', { name: 'Options WoG' }))
  await user.click(
    within(
      screen.getByRole('radiogroup', { name: 'Troop experience' }),
    ).getByRole('radio', { name: 'Off' }),
  )

  expect(screen.getByText('Troop experience')).toHaveFocus()
  expect(screen.getByRole('status')).toHaveTextContent('Applying setting…')
})

it('offers the seven modes of the map rules', async () => {
  const user = userEvent.setup()
  const values = Array.from({ length: 74 }, () => 0)

  render(
    <WogRulesContainer
      rules={{ values, status: 'failed' }}
      disabled={false}
      onChoose={vi.fn()}
    />,
  )

  await user.click(screen.getByRole('button', { name: 'Options WoG' }))

  const [, ...lastModes] = screen.getAllByRole('radio', {
    name: 'Choose without defaults',
  })

  expect(lastModes).toHaveLength(0)
  expect(
    screen.getByRole('radio', { name: 'Choose with defaults' }),
  ).toBeChecked()
  expect(screen.getByRole('status')).toHaveTextContent(
    'Setting was not confirmed. Please retry.',
  )
})

it('shows nothing when the rules cannot change', () => {
  const { container } = render(
    <WogRulesContainer rules={null} disabled onChoose={vi.fn()} />,
  )

  expect(container).toBeEmptyDOMElement()
})
