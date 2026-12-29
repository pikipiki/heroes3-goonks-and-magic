import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { createDialogOpener } from '../../web/dialog-opener.mjs'

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

function addButton(name: string): HTMLElement {
  const button = document.createElement('button')

  button.textContent = name
  document.body.append(button)

  return screen.getByRole('button', { name })
}

it('gives the focus back to the named trigger without scrolling', () => {
  const trigger = addButton('Ouvrir')

  addButton('Autre').focus()

  const focus = vi.spyOn(trigger, 'focus')
  const opener = createDialogOpener()

  opener.remember(trigger)
  opener.restore()

  expect(document.activeElement).toBe(trigger)
  expect(focus).toHaveBeenCalledWith({ preventScroll: true })

  opener.restore()

  expect(focus).toHaveBeenCalledOnce()
})

it('falls back to the focused control and skips it once removed', () => {
  const trigger = addButton('Ouvrir')
  const other = addButton('Autre')
  const opener = createDialogOpener()

  trigger.focus()
  opener.remember()
  other.focus()
  opener.restore()

  expect(document.activeElement).toBe(trigger)

  opener.remember()
  other.focus()
  trigger.remove()
  opener.restore()

  expect(document.activeElement).toBe(other)
})

it.each([
  ['nothing has the focus', (): Element | null => null],
  [
    'the focused element cannot receive it again',
    () => document.createElementNS('http://www.w3.org/1998/Math/MathML', 'mi'),
  ],
])('stays silent when %s', (reason: string, focused: () => Element | null) => {
  const other = addButton('Autre')

  other.focus()

  const opener = createDialogOpener()
  const active = vi
    .spyOn(document, 'activeElement', 'get')
    .mockReturnValue(focused())

  opener.remember()
  active.mockRestore()
  opener.restore()

  expect(document.activeElement).toBe(other)
})
