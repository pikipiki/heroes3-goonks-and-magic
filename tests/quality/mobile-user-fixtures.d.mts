import type { UserEvent } from '@testing-library/user-event'

type ControlName = string | RegExp

interface ButtonControl extends HTMLElement {
  disabled?: unknown
}

interface PlayerControls {
  readonly user: UserEvent
  button(name: ControlName): ButtonControl
  findButton(name: ControlName): ButtonControl | null
  press(name: ControlName): Promise<void>
  pressKey(control: HTMLElement): Promise<void>
  openMore(group: HTMLElement): Promise<void>
  choose(group: HTMLElement, name: ControlName): Promise<void>
}

interface TouchGestures {
  press(
    clientX: number,
    clientY: number,
    finger?: string,
  ): Promise<number | undefined>
  release(clientX: number, clientY: number, finger?: string): Promise<void>
  pressPair(): Promise<number | undefined>
  move(clientX: number, clientY: number, finger?: string): Promise<void>
  liftSecondFinger(clientX: number, clientY: number): Promise<void>
  cancel(finger?: string): void
}

export function gameShell(): HTMLElement
export function gameScene(root: HTMLElement): HTMLElement
export function gameNavigation(root: HTMLElement): HTMLElement
export function topBar(root: HTMLElement): HTMLElement
export function armySlot(army: string, slot: number): HTMLElement | null
export function statusMatching(
  area: HTMLElement,
  message: RegExp,
): HTMLElement | undefined
export function setupUser(): UserEvent
export function playerControls(area: HTMLElement): PlayerControls
export function materialField(name: ControlName): Promise<HTMLElement>
export function readOptions(combobox: HTMLElement): Promise<(string | null)[]>
export function chooseOption(
  combobox: HTMLElement,
  name: ControlName,
): Promise<void>
export function editUnrelatedField(
  user: Pick<UserEvent, 'type' | 'tab'>,
  area: HTMLElement,
): Promise<void>
export function controlPointerCapture(surface: Element, captured: boolean): void
export function touchGestures(
  user: Pick<UserEvent, 'pointer'>,
  target: Element,
): TouchGestures
