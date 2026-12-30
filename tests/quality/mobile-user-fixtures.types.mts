import type { UserEvent } from '@testing-library/user-event'

export type ControlName = string | RegExp

export interface ButtonControl extends HTMLElement {
  disabled?: unknown
}

export interface PlayerControls {
  readonly user: UserEvent
  button(name: ControlName): ButtonControl
  findButton(name: ControlName): ButtonControl | null
  press(name: ControlName): Promise<void>
  pressKey(control: HTMLElement): Promise<void>
  openMore(group: HTMLElement): Promise<void>
  choose(group: HTMLElement, name: ControlName): Promise<void>
}

export interface TouchGestures {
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
