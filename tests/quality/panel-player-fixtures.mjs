import { userEvent, within } from 'storybook/test'
import { vi } from 'vitest'

export function setupPlayer() {
  return userEvent.setup({
    advanceTimers: (delay) =>
      vi.isFakeTimers() ? vi.advanceTimersByTime(delay) : undefined,
  })
}

export function playerIn(area) {
  const user = setupPlayer()
  const button = (name) => within(area).getByRole('button', { name })
  const findButton = (name) => within(area).queryByRole('button', { name })
  const press = (name) => user.click(button(name))
  return { user, button, findButton, press }
}

export function playerFinger(target) {
  const user = setupPlayer()
  const place = (clientX, clientY) => ({
    target,
    coords: { clientX, clientY },
  })
  return {
    press: (left, top) =>
      user.pointer({ keys: '[TouchA>]', ...place(left, top) }),
    move: (left, top) =>
      user.pointer({ pointerName: 'TouchA', ...place(left, top) }),
    release: (left, top) =>
      user.pointer({ keys: '[/TouchA]', ...place(left, top) }),
  }
}
