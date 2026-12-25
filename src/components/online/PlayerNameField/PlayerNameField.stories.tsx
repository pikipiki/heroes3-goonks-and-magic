import { expect, fn } from 'storybook/test'
import { PlayerNameField } from './PlayerNameField'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'En ligne/Nom de joueur',
  component: PlayerNameField,
  args: {
    label: 'Nom de joueur',
    rule: '4 à 20 lettres (A–Z) ou chiffres, sans espaces.',
    value: '',
    disabled: false,
    onChange: fn(),
  },
} satisfies Meta<typeof PlayerNameField>

export default meta

type Story = StoryObj<typeof meta>

const writeName: Story['play'] = async ({
  args: { onChange },
  canvas,
  userEvent,
}) => {
  await userEvent.type(canvas.getByRole('textbox'), 'A')

  await expect(onChange).toHaveBeenCalledWith('A')
}

const findLockedField: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByRole('textbox')).toBeDisabled()
}

export const Vide: Story = { play: writeName }

export const Attente: Story = {
  args: { value: 'Hero1234', disabled: true },
  play: findLockedField,
}
