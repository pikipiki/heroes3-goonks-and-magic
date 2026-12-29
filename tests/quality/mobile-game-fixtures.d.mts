import type { installMobileEnv } from './mobile-fixtures.mjs'
import type { playerControls } from './mobile-user-fixtures.mjs'

type GameEnvironment = ReturnType<typeof installMobileEnv>

export interface GameFixture {
  readonly env: GameEnvironment
  readonly root: HTMLElement
  readonly navigation: HTMLElement
  readonly scene: HTMLElement
  readonly player: ReturnType<typeof playerControls>
}

export function openGame(options?: {
  readonly wide?: boolean
  readonly prepare?: () => void
}): Promise<GameFixture>

export function finishTransition(
  environment: Pick<GameEnvironment, 'runFrame'>,
): void

export function receiveGameState(
  environment: Pick<GameEnvironment, 'runFrame'>,
  state: object,
): void

export function closeGame(environment: Pick<GameEnvironment, 'restore'>): void

export function pressStaleButton(
  root: Element,
  uiName: string | null | undefined,
  attributes?: Readonly<Record<string, string>>,
): void
