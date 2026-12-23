import { afterEach, it } from 'vitest'
import { expect, screen, userEvent } from 'storybook/test'
import { protectTouchClicks } from '../../web/mobile-press.mjs'

afterEach(() => {
  document.body.innerHTML = ''
})

function mountButtons() {
  document.body.innerHTML =
    '<main><button>Open</button><button>Demolish</button></main>'
  protectTouchClicks(screen.getByRole('main'))
  return ['Open', 'Demolish'].map((name) =>
    screen.getByRole('button', { name }),
  )
}

it('keeps the focus away from the control revealed under a tapping finger', async () => {
  const user = userEvent.setup()
  const [opener, revealed] = mountButtons()

  await user.pointer([
    { keys: '[TouchA>]', target: opener },
    { keys: '[/TouchA]', target: revealed },
  ])

  expect(revealed).not.toHaveFocus()
})

it('still focuses the control that receives the whole tap', async () => {
  const user = userEvent.setup()
  const [opener, revealed] = mountButtons()

  await user.pointer({ keys: '[TouchA]', target: opener })
  expect(opener).toHaveFocus()

  await user.pointer({ keys: '[TouchA]', target: revealed })
  expect(revealed).toHaveFocus()
})
