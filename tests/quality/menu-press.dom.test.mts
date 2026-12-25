import { screen, userEvent } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { shieldFromLateClicks } from '../../generated/web/menu-press.mjs'

const AFTER_THE_SHIELD = 901
const button = document.createElement('button')
const press = vi.fn()

beforeEach(() => {
  button.textContent = 'Settings'
  button.onclick = press
  document.body.replaceChildren(button)
})

afterEach(() => {
  document.body.replaceChildren()
  press.mockClear()
})

it('stops the late click of the finger that opened the menu', async () => {
  const user = userEvent.setup()
  const raise = shieldFromLateClicks(document)
  const target = screen.getByRole('button', { name: 'Settings' })

  await user.pointer({ keys: '[TouchA>]', target })
  raise()
  await user.pointer({ keys: '[/TouchA]', target })

  expect(press).not.toHaveBeenCalled()

  await user.pointer({ keys: '[TouchA]', target })

  expect(press).toHaveBeenCalledOnce()
})

it('lets the keyboard and later clicks through', async () => {
  const user = userEvent.setup()
  const clock = vi.fn(() => 0)
  const raise = shieldFromLateClicks(document, clock)
  const target = screen.getByRole('button', { name: 'Settings' })

  raise()
  target.focus()
  await user.keyboard('{Enter}')

  expect(press).toHaveBeenCalledOnce()

  await user.pointer({ keys: '[MouseLeft>]', target })
  raise()
  clock.mockReturnValue(AFTER_THE_SHIELD)
  await user.pointer({ keys: '[/MouseLeft]', target })

  expect(press).toHaveBeenCalledTimes(2)
})
