import { screen, within } from 'storybook/test'
import { vi } from 'vitest'
import { required } from '../../src/browser/required-value.mts'
import {
  playerControls,
  setupUser,
  touchGestures,
} from './mobile-user-fixtures.mts'

import type {
  ButtonControl,
  ControlName,
} from './mobile-user-fixtures.types.mts'
import type {
  BattlePlayer,
  PointerCaptureMocks,
} from './battle-player-fixtures.types.mts'

export type { PointerCaptureMocks } from './battle-player-fixtures.types.mts'

export const mobileShell: () => HTMLElement = () =>
  screen.getByRole('region', { name: 'Heroes Goonk tactile' })

export const mobileScene: () => HTMLCanvasElement = () =>
  screen.getByLabelText<HTMLCanvasElement>('Scène de jeu tactile')

export const mobileActions: () => HTMLElement = () =>
  screen.getByRole('navigation', { name: 'Actions du jeu' })

export function captureTouches<Surface extends Element>(
  surface: Surface,
): asserts surface is Surface & PointerCaptureMocks {
  surface.setPointerCapture = vi.fn<(pointerId: number) => void>()
  surface.hasPointerCapture = vi.fn<(pointerId: number) => boolean>(() => true)
  surface.releasePointerCapture = vi.fn<(pointerId: number) => void>()
}

export async function tapAt(
  surface: Element,
  left: number,
  top: number,
): Promise<void> {
  const finger = touchGestures(setupUser(), surface)
  await finger.press(left, top)
  await finger.release(left, top)
}

export function battlePlayer(): BattlePlayer {
  const player = playerControls(mobileActions())
  const openChoices: () => Promise<HTMLElement[]> = async () => {
    await player.press(/^(?:Choose target|Choisir la cible)$/u)
    await vi.advanceTimersByTimeAsync(220)
    return screen.getAllByRole('menuitem')
  }
  const openMore: (name: ControlName) => Promise<ButtonControl> = async (
    name,
  ) => {
    await player.press(/^(?:More actions|Autres actions)$/u)
    return screen.getByRole<ButtonControl>('menuitem', { name })
  }
  return {
    ...player,
    openMore,
    pressMore: async (name) => player.user.click(await openMore(name)),
    action: () =>
      player.button(/^(?:Move|Déplacer|Attack|Attaquer|Shoot|Tirer)$/u),
    openChoices,
    async chooseTarget(name: ControlName): Promise<void> {
      await openChoices()
      await player.user.click(screen.getByRole('menuitem', { name }))
      await vi.advanceTimersByTimeAsync(220)
    },
    targetConfirmation: () =>
      required(
        within(
          required(
            player.button(/^(?:Choose target|Choisir la cible)$/u)
              .parentElement,
            'battle target confirmation group',
          ),
        ).getAllByRole<HTMLButtonElement>('button')[0],
        'battle target confirmation button',
      ),
  }
}
