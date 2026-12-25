import { afterEach, it } from 'vitest'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { protectTouchClicks } from '../../web/mobile-press.mjs'

afterEach(() => {
  document.body.innerHTML = ''
})

function mountButtons(options) {
  document.body.innerHTML =
    '<main><button>Open</button><button>Demolish</button></main>'
  protectTouchClicks(screen.getByRole('main'), options)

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

it('hides the late mouse press from the control revealed under the finger', async () => {
  const user = userEvent.setup()
  const [opener, revealed] = mountButtons()
  const pressed = fn()

  revealed.addEventListener('mousedown', pressed)

  await user.pointer([
    { keys: '[TouchA>]', target: opener },
    { keys: '[/TouchA]', target: revealed },
  ])

  expect(pressed).not.toHaveBeenCalled()

  await user.pointer({ keys: '[TouchA]', target: revealed })

  expect(pressed).toHaveBeenCalledOnce()
})

it('still focuses the control that receives the whole tap', async () => {
  const user = userEvent.setup()
  const [opener, revealed] = mountButtons()

  await user.pointer({ keys: '[TouchA]', target: opener })

  expect(opener).toHaveFocus()

  await user.pointer({ keys: '[TouchA]', target: revealed })

  expect(revealed).toHaveFocus()
})

it('hides the mouse press of a tap refused after a screen change', async () => {
  const user = userEvent.setup()
  let context = 'map'
  const [opener, revealed] = mountButtons({ context: () => context })
  const [opened, pressed] = [fn(), fn()]

  opener.addEventListener('click', opened)
  revealed.addEventListener('mousedown', pressed)

  await user.pointer({ keys: '[TouchA>]', target: opener })
  context = 'town'
  await user.pointer({ keys: '[/TouchA]', target: revealed })

  expect(opened).not.toHaveBeenCalled()
  expect(pressed).not.toHaveBeenCalled()
})
