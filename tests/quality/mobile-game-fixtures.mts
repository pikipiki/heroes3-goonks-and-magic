import { vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
  setOverviewSize,
} from './mobile-fixtures.mjs'
import {
  gameNavigation,
  gameScene,
  gameShell,
  playerControls,
  topBar,
} from './mobile-user-fixtures.mts'

import type {
  GameEnvironment,
  GameFixture,
  GameOptions,
  GameViewSizes,
} from './mobile-game-fixtures.types.mts'

export type { GameFixture } from './mobile-game-fixtures.types.mts'

declare const HTMLElement: {
  readonly prototype: Partial<Pick<Element, 'scrollIntoView'>>
}

const portrait: GameViewSizes = {
  root: [390, 844],
  top: [390, 48],
  navigation: [390, 56, 788, 0],
  scene: [390, 620, 48, 0],
  overview: [240, 240, 48, 0],
}
const landscape: GameViewSizes = {
  root: [844, 390],
  top: [844, 48],
  navigation: [844, 56, 334, 0],
  scene: [600, 320, 48, 0],
  overview: [240, 112, 48, 0],
}

export async function openGame({
  wide = false,
  prepare = () => {},
}: GameOptions = {}): Promise<GameFixture> {
  vi.useFakeTimers()
  const env = installMobileEnv({ language: 'fr' })
  HTMLElement.prototype.scrollIntoView = vi.fn<Element['scrollIntoView']>()
  prepare()
  await import('../../web/mobile.mjs')
  const root = gameShell()
  const navigation = gameNavigation(root)
  const scene = gameScene(root)
  const sizes = wide ? landscape : portrait
  setElementSize(root, ...sizes.root)
  setElementSize(topBar(root), ...sizes.top)
  setElementSize(navigation, ...sizes.navigation)
  setElementSize(scene, ...sizes.scene)
  setOverviewSize(...sizes.overview)
  vi.advanceTimersByTime(500)
  return { env, root, navigation, scene, player: playerControls(root) }
}

export function finishTransition(env: Pick<GameEnvironment, 'runFrame'>): void {
  vi.advanceTimersByTime(450)
  env.runFrame(500)
  env.runFrame(520)
}

export function receiveGameState(
  env: Pick<GameEnvironment, 'runFrame'>,
  state: object,
): void {
  sendState(state, env)
  finishTransition(env)
}

export function closeGame(env: Pick<GameEnvironment, 'restore'>): void {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  installScreenComponents().dispose()
  env.restore()
  delete HTMLElement.prototype.scrollIntoView
  document.body.innerHTML = ''
}

export function pressStaleButton(
  root: Element,
  uiName: string | null | undefined,
  attributes: Readonly<Record<string, string>> = {},
): void {
  const button = document.createElement('button')
  if (uiName) button.dataset.ui = uiName
  for (const [key, value] of Object.entries(attributes))
    button.setAttribute(key, value)
  root.append(button)
  button.click()
  button.remove()
}
