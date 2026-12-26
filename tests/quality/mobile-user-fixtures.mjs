import { screen, userEvent, waitFor, within } from 'storybook/test'
import { vi } from 'vitest'
import { interruptPointer, liftFinger } from './browser-signal-fixtures.mjs'

export function gameShell() {
  return screen.getByRole('region', { name: 'Heroes Goonk tactile' })
}

export function gameScene(root) {
  return within(root).getByLabelText('Scène de jeu tactile')
}

export function gameNavigation(root) {
  return within(root).getByRole('navigation', { name: 'Actions du jeu' })
}

export function topBar(root) {
  return within(root).getByRole('banner')
}

export function armySlot(army, slot) {
  return screen.queryByRole('button', {
    name: new RegExp(`^${army}, emplacement ${slot} :`, 'u'),
  })
}

export function statusMatching(area, message) {
  return within(area)
    .getAllByRole('status')
    .find((status) => message.test(status.textContent))
}

export function setupUser() {
  return userEvent.setup({
    advanceTimers: (delay) =>
      vi.isFakeTimers() ? vi.advanceTimersByTime(delay) : undefined,
  })
}

function replayKeyboardClick(event) {
  if (event.pointerType !== 'undefined') return
  event.stopImmediatePropagation()
  event.target.click()
}

export function playerControls(area) {
  const user = setupUser()
  const button = (name) => within(area).getByRole('button', { name })
  const findButton = (name) => within(area).queryByRole('button', { name })
  const press = (name) => user.click(button(name))
  const pressKey = async (control) => {
    control.focus()
    window.addEventListener('click', replayKeyboardClick, true)
    await user.keyboard('{Enter}')
    window.removeEventListener('click', replayKeyboardClick, true)
  }
  const openMore = (group) =>
    user.click(
      within(group).getByRole('button', {
        name: /^(?:More actions|Autres actions|Plus d’actions)$/u,
      }),
    )
  const pressInMore = async (group, name) => {
    await openMore(group)
    await user.click(within(group).getByRole('menuitem', { name }))
  }
  const choose = (group, name) => {
    const visible = within(group).queryByRole('button', { name })
    return visible ? user.click(visible) : pressInMore(group, name)
  }
  return { user, button, findButton, press, pressKey, openMore, choose }
}

async function optionsClosed() {
  if (vi.isFakeTimers()) vi.advanceTimersByTime(500)
  await waitFor(() => {
    if (screen.queryByRole('listbox', { hidden: true }))
      throw new Error('Options still open')
  })
}

export function materialField(name) {
  return waitFor(() => {
    const field = screen.getByRole('combobox', { name })
    if (field instanceof HTMLSelectElement)
      throw new Error(`The ${name} field is not mounted yet`)
    return field
  })
}

async function openOptions(combobox) {
  combobox.focus()
  await setupUser().keyboard('{Enter}')
  return screen.getAllByRole('option')
}

export async function readOptions(combobox) {
  const labels = (await openOptions(combobox)).map(
    (option) => option.textContent,
  )
  await setupUser().keyboard('{Escape}')
  await optionsClosed()
  return labels
}

export async function chooseOption(combobox, name) {
  await openOptions(combobox)
  screen.getByRole('option', { name }).click()
  await optionsClosed()
}

export async function editUnrelatedField(user, area) {
  const field = document.createElement('input')
  area.append(field)
  await user.type(field, '1')
  await user.tab()
  field.remove()
}

export function controlPointerCapture(surface, captured) {
  surface.setPointerCapture = vi.fn()
  surface.hasPointerCapture = vi.fn(() => captured)
  surface.releasePointerCapture = vi.fn()
}

const heldTouches = new WeakMap()

function touchesOf(user) {
  if (!heldTouches.has(user)) heldTouches.set(user, new Map())
  return heldTouches.get(user)
}

export function touchGestures(user, target) {
  const held = touchesOf(user)
  const place = (clientX, clientY, element = target) => ({
    target: element,
    coords: { clientX, clientY },
  })
  const press = async (clientX, clientY, finger = 'TouchA') => {
    window.addEventListener(
      'pointerdown',
      ({ pointerId }) => held.set(finger, pointerId),
      { once: true, capture: true },
    )
    await user.pointer({ keys: `[${finger}>]`, ...place(clientX, clientY) })
    return held.get(finger)
  }
  const release = async (clientX, clientY, finger = 'TouchA') => {
    const contact = held.get(finger)
    held.delete(finger)
    await user.pointer({ keys: `[/${finger}]`, ...place(clientX, clientY) })
    if (held.size) liftFinger(target, contact, { clientX, clientY })
  }
  return {
    press,
    release,
    async pressPair() {
      const first = await press(210, 180)
      await press(330, 180, 'TouchB')
      return first
    },
    move: (clientX, clientY, finger = 'TouchA') =>
      user.pointer({ pointerName: finger, ...place(clientX, clientY) }),
    liftSecondFinger: (clientX, clientY) => release(clientX, clientY, 'TouchB'),
    cancel: (finger = 'TouchA') => interruptPointer(target, held.get(finger)),
  }
}
