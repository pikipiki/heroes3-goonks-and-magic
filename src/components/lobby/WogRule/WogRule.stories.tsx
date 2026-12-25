import { expect, fn, screen } from 'storybook/test'
import { WogRule } from './WogRule'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Salon/Règle WoG',
  component: WogRule,
  args: {
    title: 'Commandants',
    help: 'Un commandant accompagne chaque héros compatible.',
    choices: [
      { value: -1, label: 'Carte' },
      { value: 1, label: 'Oui' },
      { value: 0, label: 'Non' },
    ],
    value: -1,
    disabled: false,
    onChoose: fn(),
  },
} satisfies Meta<typeof WogRule>

export default meta

type Story = StoryObj<typeof meta>

const chooseYes: Story['play'] = async ({ args: { onChoose }, userEvent }) => {
  await userEvent.click(screen.getByRole('radio', { name: 'Oui' }))

  await expect(onChoose).toHaveBeenCalledWith(1)
}

export const Modifiable: Story = { play: chooseYes }

export const Verrouillée: Story = { args: { disabled: true } }
