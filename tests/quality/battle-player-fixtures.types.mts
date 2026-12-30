import type { Mock } from 'vitest'
import type {
  ButtonControl,
  ControlName,
  PlayerControls,
} from './mobile-user-fixtures.types.mts'

export interface BattlePlayer extends Omit<PlayerControls, 'openMore'> {
  readonly action: () => ButtonControl
  readonly openMore: (name: ControlName) => Promise<ButtonControl>
  readonly pressMore: (name: ControlName) => Promise<void>
  readonly openChoices: () => Promise<HTMLElement[]>
  readonly chooseTarget: (name: ControlName) => Promise<void>
  readonly targetConfirmation: () => HTMLButtonElement
}

export interface PointerCaptureMocks {
  readonly setPointerCapture: Mock<(pointerId: number) => void>
  readonly hasPointerCapture: Mock<(pointerId: number) => boolean>
  readonly releasePointerCapture: Mock<(pointerId: number) => void>
}
