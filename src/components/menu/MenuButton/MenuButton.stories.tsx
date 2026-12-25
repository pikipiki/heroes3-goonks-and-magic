import { expect, fn } from 'storybook/test'
import { MenuButton } from './MenuButton'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Menu du jeu/Bouton',
  component: MenuButton,
  args: { name: 'settings', label: 'Réglages', onPress: fn() },
} satisfies Meta<typeof MenuButton>

export default meta

type Story = StoryObj<typeof meta>

const pressButton: Story['play'] = async ({
  args: { onPress },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('button', { name: 'Réglages' }))

  await expect(onPress).toHaveBeenCalledOnce()
}

const findSwitch: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByRole('switch', { name: 'Son' })).toBeChecked()
}

export const Commande: Story = { play: pressButton }

export const Interrupteur: Story = {
  args: {
    name: 'sound',
    label: '🔊 Son activé',
    accessibleName: 'Son',
    tone: 'primary',
    switchedOn: true,
  },
  play: findSwitch,
}

export const Occupe: Story = {
  args: { name: 'save', label: 'Sauvegarder', busy: true, disabled: true },
}
