import { screen, userEvent, waitFor, within } from 'storybook/test'
import { vi } from 'vitest'
import { interruptPointer, liftFinger } from './browser-signal-fixtures.mts'
import { required } from '../../src/browser/required-value.mts'

import type { UserEvent } from '@testing-library/user-event'
import type {
  ControlName,
  ButtonControl,
  PlayerControls,
  TouchGestures,
} from './mobile-user-fixtures.types.mts'

export function gameShell(): HTMLElement {
  return screen.getByRole('region', { name: 'Heroes Goonk tactile' })
}

export function gameScene(root: HTMLElement): HTMLCanvasElement {
  return within(root).getByLabelText<HTMLCanvasElement>('Scène de jeu tactile')
}

export function gameNavigation(root: HTMLElement): HTMLElement {
  return within(root).getByRole('navigation', { name: 'Actions du jeu' })
}

export function topBar(root: HTMLElement): HTMLElement {
  return within(root).getByRole('banner')
}

export function armySlot(army: string, slot: number): HTMLElement | null {
  return screen.queryByRole('button', {
    name: new RegExp(`^${army}, emplacement ${slot} :`, 'u'),
  })
}

export function statusMatching(
  area: HTMLElement,
  message: RegExp,
): HTMLElement | undefined {
  return within(area)
    .getAllByRole('status')
    .find((status) =>
      message.test(required(status.textContent, 'game status text')),
    )
}

export function setupUser(): UserEvent {
  return userEvent.setup({
    advanceTimers: (delay) =>
      vi.isFakeTimers() ? vi.advanceTimersByTime(delay) : undefined,
  })
}

function replayKeyboardClick(
  event: MouseEvent & { pointerType?: unknown },
): void {
  if (event.pointerType !== 'undefined') return
  event.stopImmediatePropagation()
  if (!(event.target instanceof HTMLElement)) {
    throw new Error('Missing fixture keyboard target')
  }

  event.target.click()
}

export function playerControls(area: HTMLElement): PlayerControls {
  const user = setupUser()
  const button: (name: ControlName) => ButtonControl = (name) =>
    within(area).getByRole('button', { name })
  const findButton: (name: ControlName) => ButtonControl | null = (name) =>
    within(area).queryByRole('button', { name })
  const press: PlayerControls['press'] = (name) => user.click(button(name))
  const pressKey: PlayerControls['pressKey'] = async (control) => {
    control.focus()
    window.addEventListener('click', replayKeyboardClick, true)
    await user.keyboard('{Enter}')
    window.removeEventListener('click', replayKeyboardClick, true)
  }
  const openMore: PlayerControls['openMore'] = (group) =>
    user.click(
      within(group).getByRole('button', {
        name: /^(?:More actions|Autres actions|Plus d’actions)$/u,
      }),
    )
  const pressInMore: PlayerControls['choose'] = async (group, name) => {
    await openMore(group)
    await user.click(within(group).getByRole('menuitem', { name }))
  }
  const choose: PlayerControls['choose'] = (group, name) => {
    const visible = within(group).queryByRole('button', { name })
    return visible ? user.click(visible) : pressInMore(group, name)
  }
  return { user, button, findButton, press, pressKey, openMore, choose }
}

async function optionsClosed(): Promise<void> {
  if (vi.isFakeTimers()) vi.advanceTimersByTime(500)
  await waitFor(() => {
    if (screen.queryByRole('listbox', { hidden: true }))
      throw new Error('Options still open')
  })
}

export function materialField(name: ControlName): Promise<HTMLElement> {
  return waitFor(() => {
    const field = screen.getByRole('combobox', { name })
    if (field instanceof HTMLSelectElement)
      throw new Error(`The ${name} field is not mounted yet`)
    return field
  })
}

async function openOptions(combobox: HTMLElement): Promise<HTMLElement[]> {
  combobox.focus()
  await setupUser().keyboard('{Enter}')
  return screen.getAllByRole('option')
}

export async function readOptions(
  combobox: HTMLElement,
): Promise<(string | null)[]> {
  const labels = (await openOptions(combobox)).map(
    (option) => option.textContent,
  )
  await setupUser().keyboard('{Escape}')
  await optionsClosed()
  return labels
}

export async function chooseOption(
  combobox: HTMLElement,
  name: ControlName,
): Promise<void> {
  await openOptions(combobox)
  screen.getByRole('option', { name }).click()
  await optionsClosed()
}

export async function editUnrelatedField(
  user: Pick<UserEvent, 'type' | 'tab'>,
  area: HTMLElement,
): Promise<void> {
  const field = document.createElement('input')
  area.append(field)
  await user.type(field, '1')
  await user.tab()
  field.remove()
}

export function controlPointerCapture(
  surface: Element,
  captured: boolean,
): void {
  surface.setPointerCapture = vi.fn()
  surface.hasPointerCapture = vi.fn(() => captured)
  surface.releasePointerCapture = vi.fn()
}

const heldTouches = new WeakMap<
  Pick<UserEvent, 'pointer'>,
  Map<string, number>
>()

function touchesOf(user: Pick<UserEvent, 'pointer'>): Map<string, number> {
  if (!heldTouches.has(user)) heldTouches.set(user, new Map<string, number>())
  return required(heldTouches.get(user), 'held touch map')
}

export function touchGestures(
  user: Pick<UserEvent, 'pointer'>,
  target: Element,
): TouchGestures {
  const held = touchesOf(user)
  const place = (
    clientX: number,
    clientY: number,
    element = target,
  ): { target: Element; coords: { clientX: number; clientY: number } } => ({
    target: element,
    coords: { clientX, clientY },
  })
  const press: TouchGestures['press'] = async (
    clientX,
    clientY,
    finger = 'TouchA',
  ) => {
    window.addEventListener(
      'pointerdown',
      ({ pointerId }) => held.set(finger, pointerId),
      { once: true, capture: true },
    )
    await user.pointer({ keys: `[${finger}>]`, ...place(clientX, clientY) })
    return held.get(finger)
  }
  const release: TouchGestures['release'] = async (
    clientX,
    clientY,
    finger = 'TouchA',
  ) => {
    const contact = held.get(finger)
    held.delete(finger)
    await user.pointer({ keys: `[/${finger}]`, ...place(clientX, clientY) })
    if (held.size)
      liftFinger(target, required(contact, 'touch contact'), {
        clientX,
        clientY,
      })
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
    cancel: (finger = 'TouchA') =>
      interruptPointer(
        target,
        required(held.get(finger), 'interrupted touch contact'),
      ),
  }
}
