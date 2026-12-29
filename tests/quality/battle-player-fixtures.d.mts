import type { userEvent } from 'storybook/test'

type ControlName = string | RegExp

interface BattlePlayer {
  readonly user: ReturnType<typeof userEvent.setup>
  readonly button: (name: ControlName) => HTMLButtonElement
  readonly findButton: (name: ControlName) => HTMLButtonElement | null
  readonly press: (name: ControlName) => Promise<void>
  readonly pressKey: (control: HTMLElement) => Promise<void>
  readonly action: () => HTMLButtonElement
  readonly openMore: (name: ControlName) => Promise<HTMLElement>
  readonly pressMore: (name: ControlName) => Promise<void>
  readonly openChoices: () => Promise<HTMLElement[]>
  readonly choose: (group: HTMLElement, name: ControlName) => Promise<void>
  readonly chooseTarget: (name: ControlName) => Promise<void>
  readonly targetConfirmation: () => HTMLButtonElement
}

export function mobileShell(): HTMLElement
export function mobileScene(): HTMLCanvasElement
export function mobileActions(): HTMLElement
export function captureTouches(surface: Element): void
export function tapAt(
  surface: Element,
  left: number,
  top: number,
): Promise<void>
export function battlePlayer(): BattlePlayer
