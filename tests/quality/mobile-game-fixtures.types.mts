import type { installMobileEnv } from './mobile-fixtures.mts'
import type { playerControls } from './mobile-user-fixtures.mts'

export type GameEnvironment = ReturnType<typeof installMobileEnv>

export interface GameFixture {
  readonly env: GameEnvironment
  readonly root: HTMLElement
  readonly navigation: HTMLElement
  readonly scene: HTMLCanvasElement
  readonly player: ReturnType<typeof playerControls>
}

export interface GameOptions {
  readonly wide?: boolean
  readonly prepare?: () => void
}

type GameBox = [width: number, height: number, top?: number, left?: number]

export interface GameViewSizes {
  readonly root: GameBox
  readonly top: GameBox
  readonly navigation: GameBox
  readonly scene: GameBox
  readonly overview: GameBox
}
