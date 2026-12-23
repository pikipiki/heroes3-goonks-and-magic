import { screen, within } from 'storybook/test'
import { playerControls } from './mobile-user-fixtures.mjs'

export const menuPlayer = playerControls(document.body)

export const menuButton = () =>
  screen.queryByRole('button', { name: /^(?:Menu du jeu|Game menu)$/u })

export const gameMenuDialog = () => within(screen.getByRole('dialog'))

export async function openMenuPage(name) {
  await menuPlayer.user.click(menuButton())
  if (name) await menuPlayer.press(name)
}
