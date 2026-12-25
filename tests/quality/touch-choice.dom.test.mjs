import { beforeEach, it } from 'vitest'
import { expect, screen, userEvent } from 'storybook/test'
import { protectTouchClicks } from '../../web/mobile-press.mjs'

const choice = (name) => screen.getByRole('checkbox', { name })

const words = (name) => screen.getByText(name)

let user

beforeEach(() => {
  document.body.innerHTML = `<main><p>Rules</p>
    <label><input type="checkbox"><span>Sanctuary</span></label>
    <label><input type="checkbox"><span>Loan bank</span></label>
    <label><span>Note</span></label></main>`
  protectTouchClicks(screen.getByRole('main'))
  user = userEvent.setup()
})

const press = (pressed, released) =>
  user.pointer([
    { keys: '[TouchA>]', target: pressed },
    { keys: '[/TouchA]', target: released },
  ])

it('chooses the pressed option when the list moves under the finger', async () => {
  await press(choice('Loan bank'), choice('Sanctuary'))

  expect(choice('Loan bank')).toBeChecked()
  expect(choice('Sanctuary')).not.toBeChecked()
})

it('chooses the pressed option when the list leaves the finger', async () => {
  await press(choice('Loan bank'), words('Rules'))

  expect(choice('Loan bank')).toBeChecked()
})

it('changes nothing when the finger travels away from the option', async () => {
  await user.pointer([
    { keys: '[TouchA>]', target: choice('Loan bank') },
    {
      keys: '[/TouchA]',
      target: words('Rules'),
      coords: { clientX: 40, clientY: 90 },
    },
  ])

  expect(choice('Loan bank')).not.toBeChecked()
})

it('chooses an option once when the list stays in place', async () => {
  await press(choice('Loan bank'), choice('Loan bank'))

  expect(choice('Loan bank')).toBeChecked()
})

it('leaves every option alone when the press started elsewhere', async () => {
  await press(words('Rules'), words('Rules'))
  await press(words('Note'), choice('Sanctuary'))

  expect(choice('Loan bank')).not.toBeChecked()
  expect(choice('Sanctuary')).not.toBeChecked()
})

it('ignores a pressed option that left the page', async () => {
  const removed = choice('Loan bank')

  await user.pointer({ keys: '[TouchA>]', target: removed })
  removed.closest('label').remove()
  await user.pointer({ keys: '[/TouchA]', target: choice('Sanctuary') })

  expect(removed).not.toBeChecked()
  expect(choice('Sanctuary')).not.toBeChecked()
})

it('keeps the keyboard choice', async () => {
  await user.tab()
  await user.keyboard(' ')

  expect(choice('Sanctuary')).toBeChecked()
})
