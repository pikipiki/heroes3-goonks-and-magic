import { expect, fn } from 'storybook/test'
import { MenuActions } from './MenuActions'
import type { Meta, StoryObj } from '@storybook/react-vite'

const openGame = fn()

const meta = {
  title: 'Accueil/Menu',
  component: MenuActions,
  args: {
    title: 'Le royaume des Goonks',
    hints: ['Une aventure au bout des doigts.', 'Explore et construis.'],
    actions: [
      {
        name: 'new',
        label: 'Nouvelle aventure',
        tone: 'primary',
        onChoose: openGame,
      },
      { name: 'saves', label: 'Charger une partie', onChoose: fn() },
      { name: 'back', label: 'Retour', tone: 'back', onChoose: fn() },
    ],
  },
} satisfies Meta<typeof MenuActions>

export default meta

type Story = StoryObj<typeof meta>

const openNewGame: Story['play'] = async ({ canvas, userEvent }) => {
  await userEvent.click(
    canvas.getByRole('button', { name: 'Nouvelle aventure' }),
  )

  await expect(openGame).toHaveBeenCalledOnce()
}

const findHeldChoice: Story['play'] = async ({ canvas }) => {
  await expect(
    canvas.getByRole('button', { name: 'Charger une partie' }),
  ).toBeDisabled()
}

export const Disponible: Story = { play: openNewGame }

export const Bloque: Story = {
  args: {
    actions: [
      {
        name: 'saves',
        label: 'Charger une partie',
        disabled: true,
        onChoose: fn(),
      },
    ],
  },
  play: findHeldChoice,
}
