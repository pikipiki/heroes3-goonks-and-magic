import type { userEvent } from 'storybook/test'
import type { Mock } from 'vitest'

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
export interface PointerCaptureMocks {
  readonly setPointerCapture: Mock<(pointerId: number) => void>
  readonly hasPointerCapture: Mock<(pointerId: number) => boolean>
  readonly releasePointerCapture: Mock<(pointerId: number) => void>
}

export function captureTouches<Surface extends Element>(
  surface: Surface,
): asserts surface is Surface & PointerCaptureMocks
export function tapAt(
  surface: Element,
  left: number,
  top: number,
): Promise<void>
export function battlePlayer(): BattlePlayer
