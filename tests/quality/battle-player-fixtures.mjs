import { screen, within } from 'storybook/test'
import { vi } from 'vitest'
import {
  playerControls,
  setupUser,
  touchGestures,
} from './mobile-user-fixtures.mjs'

export const mobileShell = () =>
  screen.getByRole('region', { name: 'Heroes Goonk tactile' })

export const mobileScene = () => screen.getByLabelText('Scène de jeu tactile')

export const mobileActions = () =>
  screen.getByRole('navigation', { name: 'Actions du jeu' })

export function captureTouches(surface) {
  surface.setPointerCapture = vi.fn()
  surface.hasPointerCapture = vi.fn(() => true)
  surface.releasePointerCapture = vi.fn()
}

export async function tapAt(surface, left, top) {
  const finger = touchGestures(setupUser(), surface)
  await finger.press(left, top)
  await finger.release(left, top)
}

export function battlePlayer() {
  const player = playerControls(mobileActions())
  const openChoices = async () => {
    await player.press(/^(?:Choose target|Choisir la cible)$/u)
    await vi.advanceTimersByTimeAsync(220)
    return screen.getAllByRole('menuitem')
  }
  const openMore = async (name) => {
    await player.press(/^(?:More actions|Autres actions)$/u)
    return screen.getByRole('menuitem', { name })
  }
  return {
    ...player,
    openMore,
    pressMore: async (name) => player.user.click(await openMore(name)),
    action: () =>
      player.button(/^(?:Move|Déplacer|Attack|Attaquer|Shoot|Tirer)$/u),
    openChoices,
    async chooseTarget(name) {
      await openChoices()
      await player.user.click(screen.getByRole('menuitem', { name }))
      await vi.advanceTimersByTimeAsync(220)
    },
    targetConfirmation: () =>
      within(
        player.button(/^(?:Choose target|Choisir la cible)$/u).parentElement,
      ).getAllByRole('button')[0],
  }
}
