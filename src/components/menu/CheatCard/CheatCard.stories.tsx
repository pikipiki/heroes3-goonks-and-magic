import { expect, fn } from 'storybook/test'
import { CheatCard } from './CheatCard'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Menu du jeu/Code de triche',
  component: CheatCard,
  args: {
    cheatId: 2,
    title: 'Révéler la carte',
    help: 'Dévoile la carte pour ton joueur.',
    code: 'vcmimap',
    applyLabel: 'Appliquer',
    obstacle: null,
    onApply: fn(),
  },
} satisfies Meta<typeof CheatCard>

export default meta

type Story = StoryObj<typeof meta>

const applyCheat: Story['play'] = async ({
  args: { onApply },
  canvas,
  userEvent,
}) => {
  await userEvent.click(
    canvas.getByRole('button', { name: 'Appliquer : Révéler la carte' }),
  )

  await expect(onApply).toHaveBeenCalledOnce()
}

const findObstacle: Story['play'] = async ({ canvas }) => {
  const button = canvas.getByRole('button')

  await expect(button).toBeDisabled()
  await expect(button).toHaveTextContent('Sélectionne un héros.')
}

export const Disponible: Story = { play: applyCheat }

export const Bloque: Story = {
  args: { obstacle: 'Sélectionne un héros.' },
  play: findObstacle,
}
